import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  createServerRazorpayOrder,
  verifyServerRazorpayPayment,
  reportRazorpayOutcome,
} from '../services/payments';
import {
  sendOrderEmail,
  sendOrderSms,
  triggerLocalNotification,
} from '../services/notifications';
import { formatINR } from '../theme/colors';
import MapAddressPicker from '../components/MapAddressPicker';
import RazorpayModal from '../components/RazorpayModal';

export default function CheckoutScreen({ navigation }) {
  const { items, subtotal, discount, shipping, total, appliedCoupon, clearCart } = useCart();
  const { user, profile, isApprovedDealer, setDemoOrders } = useAuth();
  const { colors } = useTheme();

  const [fullName, setFullName] = useState(profile?.businessName || profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [address, setAddress] = useState('Saidapet, Chennai, Tamil Nadu 600015');
  const [coordinates, setCoordinates] = useState({ lat: 13.0213, lng: 80.2231 });

  const [mapOpen, setMapOpen] = useState(false);
  const [rzpOpen, setRzpOpen] = useState(false);
  const [busyLabel, setBusyLabel] = useState('');
  const [activeOrder, setActiveOrder] = useState(null); // { orderId, razorpayOrderId, keyId, amountPaise, totalAmount, ... }

  // Step 1: Create authoritative PENDING order on the trusted backend (ignores client prices)
  const startPayment = async () => {
    if (!fullName.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Missing details', 'Please enter name, phone, and confirm your delivery address.');
      return;
    }

    // Local preview-only mode (when user tapped Demo Preview button)
    if (user?.isDemo) {
      const demoRef = `CFN-DEMO-${Math.floor(1000 + Math.random() * 9000)}`;
      const demoOrder = {
        orderId: demoRef,
        userId: user.uid,
        orderRole: isApprovedDealer ? 'dealer' : 'customer',
        customerName: fullName.trim(),
        totalAmount: total,
        paymentStatus: 'Pending',
        status: 'Pending Payment',
        razorpayPaymentId: '',
        items,
        createdAt: new Date().toISOString(),
      };
      setDemoOrders((prev) => [{ ...demoOrder, id: demoRef }, ...prev]);
      clearCart();
      navigation.replace('OrderSuccess', { order: demoOrder });
      return;
    }

    setBusyLabel('Creating secure order...');
    try {
      const serverOrder = await createServerRazorpayOrder({
        items,
        couponCode: appliedCoupon,
        customerName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        coordinates,
      });

      setActiveOrder(serverOrder);
      setRzpOpen(true);
    } catch (err) {
      Alert.alert(
        err?.code === 'order/insufficient-stock' ? 'Insufficient Stock' : 'Order Setup Failed',
        err?.message || 'Unable to initialize Razorpay order. Please try again.'
      );
    } finally {
      setBusyLabel('');
    }
  };

  // Step 2: Verify HMAC-SHA256 payment signature server-side (idempotent transaction)
  const handlePaymentSuccess = async (paymentData) => {
    setRzpOpen(false);
    if (!activeOrder) return;

    setBusyLabel('Verifying payment signature...');
    try {
      const verified = await verifyServerRazorpayPayment({
        orderId: activeOrder.orderId,
        razorpay_order_id: paymentData.razorpay_order_id,
        razorpay_payment_id: paymentData.razorpay_payment_id,
        razorpay_signature: paymentData.razorpay_signature,
      });

      await Promise.allSettled([
        triggerLocalNotification(
          `Order Confirmed: ${verified.orderId}`,
          `Payment ${formatINR(verified.totalAmount)} verified securely.`
        ),
        sendOrderEmail({
          toEmail: email.trim(),
          toName: fullName.trim(),
          orderId: verified.orderId,
          amount: verified.totalAmount,
        }),
        sendOrderSms({
          phone: phone.trim(),
          orderId: verified.orderId,
          amount: verified.totalAmount,
        }),
      ]);

      clearCart();
      navigation.replace('OrderSuccess', {
        order: {
          orderId: verified.orderId,
          razorpayPaymentId: verified.razorpayPaymentId,
          totalAmount: verified.totalAmount,
          paymentStatus: verified.paymentStatus,
          status: verified.status,
        },
      });
    } catch (err) {
      const serverData = err?.data || {};
      const status = serverData.status || 'Payment Failed';
      const paymentStatus = serverData.paymentStatus || 'Pending';

      clearCart();
      navigation.replace('OrderSuccess', {
        order: {
          orderId: activeOrder.orderId,
          razorpayPaymentId: paymentData.razorpay_payment_id || '',
          totalAmount: activeOrder.totalAmount,
          paymentStatus,
          status,
          errorMessage: err?.message || 'Payment verification failed.',
        },
      });
    } finally {
      setBusyLabel('');
    }
  };

  const handlePaymentFailure = async (message) => {
    setRzpOpen(false);
    if (activeOrder?.orderId) {
      await reportRazorpayOutcome({
        orderId: activeOrder.orderId,
        outcome: 'failed',
        reason: message,
      }).catch(() => {});
    }
    Alert.alert('Payment Failed', message || 'Payment was declined. Your order has not been charged.');
  };

  const handlePaymentDismiss = async () => {
    setRzpOpen(false);
    if (activeOrder?.orderId) {
      await reportRazorpayOutcome({
        orderId: activeOrder.orderId,
        outcome: 'cancelled',
        reason: 'User closed Razorpay checkout modal.',
      }).catch(() => {});
    }
    Alert.alert(
      'Payment Cancelled',
      `Checkout closed. Order ${activeOrder?.orderId || ''} was marked Cancelled and stock was not deducted.`
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
        {/* Contact Details */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>1. Contact Information</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full Name / Business Name"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
          />
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="Phone (+91...)"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
          />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email Address (for confirmation)"
            placeholderTextColor={colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
          />
        </View>

        {/* OpenStreetMap Delivery Address */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: colors.text, marginBottom: 0 }]}>2. Delivery Address</Text>
            <TouchableOpacity
              onPress={() => setMapOpen(true)}
              style={[styles.mapBtn, { backgroundColor: colors.primarySoft }]}
            >
              <Ionicons name="map" size={15} color={colors.primary} />
              <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 12 }}>Pick on Map</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            value={address}
            onChangeText={setAddress}
            multiline
            numberOfLines={3}
            placeholder="Enter complete delivery address"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.bg,
                borderColor: colors.border,
                marginTop: 12,
                textAlignVertical: 'top',
                minHeight: 74,
              },
            ]}
          />
          <Text style={[styles.coordHint, { color: colors.textMuted }]}>
            📍 Pin: {coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)} (OpenStreetMap — Free)
          </Text>
        </View>

        {/* Payment Summary */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>3. Estimated Payment Summary</Text>
          {items.map((i) => (
            <View key={i.id} style={styles.line}>
              <Text style={{ color: colors.textMuted, flex: 1, fontSize: 12 }} numberOfLines={1}>
                {i.quantity}× {i.name}
              </Text>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>
                {formatINR(i.price * i.quantity)}
              </Text>
            </View>
          ))}
          {discount > 0 && (
            <View style={styles.line}>
              <Text style={{ color: colors.accent, fontSize: 12 }}>Promo ({appliedCoupon})</Text>
              <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 12 }}>-{formatINR(discount)}</Text>
            </View>
          )}
          <View style={styles.line}>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Shipping</Text>
            <Text style={{ color: shipping === 0 ? colors.accent : colors.text, fontWeight: '700', fontSize: 12 }}>
              {shipping === 0 ? 'FREE' : formatINR(shipping)}
            </Text>
          </View>
          <View style={[styles.line, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 6 }]}>
            <Text style={{ color: colors.text, fontWeight: '900', fontSize: 16 }}>Total</Text>
            <Text style={{ color: colors.accent, fontWeight: '900', fontSize: 19 }}>{formatINR(total)}</Text>
          </View>
          <Text style={{ color: colors.textMuted, fontSize: 10.5, marginTop: 6 }}>
            Final payable amount is recalculated server-side from Firestore catalog prices.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity
          disabled={Boolean(busyLabel)}
          onPress={startPayment}
          style={[styles.payBtn, { backgroundColor: colors.accent, opacity: busyLabel ? 0.6 : 1 }]}
        >
          <Ionicons name="shield-checkmark" size={20} color="#fff" />
          <Text style={styles.payText}>
            {busyLabel || `Pay ${formatINR(total)} via Razorpay`}
          </Text>
        </TouchableOpacity>
        <Text style={[styles.testNote, { color: colors.textMuted }]}>
          Razorpay TEST MODE · Server-side signature verification
        </Text>
      </View>

      <MapAddressPicker
        visible={mapOpen}
        initialCoords={coordinates}
        onClose={() => setMapOpen(false)}
        onConfirm={({ address: addr, coordinates: c }) => {
          setAddress(addr);
          setCoordinates(c);
          setMapOpen(false);
        }}
      />

      {activeOrder && (
        <RazorpayModal
          visible={rzpOpen}
          keyId={activeOrder.keyId}
          razorpayOrderId={activeOrder.razorpayOrderId}
          amountPaise={activeOrder.amountPaise}
          orderRef={activeOrder.orderId}
          description={`Califnco Aqua (${activeOrder.items?.length || items.length} item(s))`}
          prefill={{ name: fullName, email, phone }}
          onSuccess={handlePaymentSuccess}
          onFailure={handlePaymentFailure}
          onDismiss={handlePaymentDismiss}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '800', marginBottom: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 11, fontSize: 13.5, marginBottom: 10 },
  coordHint: { fontSize: 11, fontWeight: '600' },
  line: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, gap: 12 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, padding: 16 },
  payBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 14 },
  payText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  testNote: { textAlign: 'center', fontSize: 10.5, marginTop: 6, fontWeight: '600' },
});
