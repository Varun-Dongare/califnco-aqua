import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { formatINR } from '../theme/colors';

export default function OrderSuccessScreen({ route, navigation }) {
  const { order } = route.params || {};
  const { colors } = useTheme();
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
  }, [pop]);

  const status = order?.status || 'Pending Payment';
  const paymentStatus = order?.paymentStatus || 'Pending';
  const isConfirmed = paymentStatus === 'Paid' && status === 'Confirmed';
  const isPending = paymentStatus === 'Pending';

  const iconName = isConfirmed ? 'checkmark-circle' : isPending ? 'time' : 'alert-circle';
  const accentColor = isConfirmed ? colors.accent : isPending ? colors.warning : colors.danger;
  const accentSoft = isConfirmed ? colors.accentSoft : isPending ? colors.warningSoft : colors.dangerSoft;

  const heading = isConfirmed
    ? 'Payment Verified!'
    : isPending
    ? 'Order Created (Payment Pending)'
    : status === 'Insufficient Stock'
    ? 'Out of Stock — Refund Queued'
    : 'Payment Not Verified';

  const subtitle = isConfirmed
    ? 'Your Razorpay signature was verified server-side and stock has been reserved.'
    : isPending
    ? 'Complete payment in Razorpay to confirm your order and reserve inventory.'
    : order?.errorMessage || 'Your order could not be confirmed. Check Orders for details.';

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Animated.View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, transform: [{ scale: pop }] },
        ]}
      >
        <View style={[styles.circle, { backgroundColor: accentSoft }]}>
          <Ionicons name={iconName} size={64} color={accentColor} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{heading}</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>{subtitle}</Text>

        <View style={[styles.box, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <View style={styles.line}>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Order ID</Text>
            <Text style={{ color: colors.primary, fontWeight: '900', fontSize: 13 }}>{order?.orderId || '—'}</Text>
          </View>
          <View style={styles.line}>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Payment Status</Text>
            <Text style={{ color: accentColor, fontWeight: '800', fontSize: 12 }}>{paymentStatus}</Text>
          </View>
          <View style={styles.line}>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Order Status</Text>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>{status}</Text>
          </View>
          <View style={styles.line}>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Razorpay Payment ID</Text>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>
              {order?.razorpayPaymentId || 'Not captured'}
            </Text>
          </View>
          <View style={styles.line}>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Amount</Text>
            <Text style={{ color: accentColor, fontWeight: '900', fontSize: 15 }}>
              {formatINR(order?.totalAmount)}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('MainTabs', { screen: 'OrdersTab' })}
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.primaryText}>Track Order Live</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate('MainTabs', { screen: 'CatalogTab' })}
          style={styles.secondaryBtn}
        >
          <Text style={{ color: colors.textMuted, fontWeight: '700' }}>Continue Shopping</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  card: { borderRadius: 26, borderWidth: 1, padding: 24, alignItems: 'center' },
  circle: { width: 98, height: 98, borderRadius: 49, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { fontSize: 22, fontWeight: '900', textAlign: 'center' },
  sub: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  box: { width: '100%', borderRadius: 16, borderWidth: 1, padding: 14, marginTop: 18, gap: 10 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  primaryBtn: { width: '100%', paddingVertical: 14, borderRadius: 14, alignItems: 'center', marginTop: 20 },
  primaryText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  secondaryBtn: { marginTop: 12, paddingVertical: 8 },
});
