import React, { useState } from 'react';
import {
  FlatList,
  Image,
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
import { formatINR } from '../theme/colors';
import { getProductImageSource } from '../data/productImages';

export default function CartScreen({ navigation }) {
  const {
    items,
    subtotal,
    discount,
    shipping,
    total,
    appliedCoupon,
    updateQty,
    removeItem,
    applyCoupon,
    clearCoupon,
  } = useCart();
  const { isApprovedDealer } = useAuth();
  const { colors } = useTheme();
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState('');

  const handleApply = () => {
    const res = applyCoupon(couponInput);
    setCouponMsg(res.message);
    if (res.ok) setCouponInput('');
  };

  if (items.length === 0) {
    return (
      <View style={[styles.emptyWrap, { backgroundColor: colors.bg }]}>
        <Ionicons name="cart-outline" size={64} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Your cart is empty</Text>
        <Text style={[styles.emptySub, { color: colors.textMuted }]}>
          Explore 52+ water purifiers, dispensers, pumps, filters & spares.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('CatalogTab')}
          style={[styles.shopBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={{ color: '#fff', fontWeight: '800' }}>Browse Catalog</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {isApprovedDealer ? 'Wholesale Bulk Cart' : 'Your Cart'} ({items.length})
        </Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 240 }}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Image source={getProductImageSource(item.image)} style={styles.thumb} resizeMode="contain" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={2}>{item.name}</Text>
              <Text style={[styles.itemPrice, { color: isApprovedDealer ? colors.dealer : colors.accent }]}>
                {formatINR(item.price)} <Text style={{ color: colors.textMuted, fontWeight: '500', fontSize: 11 }}>/ unit</Text>
              </Text>
              <View style={styles.qtyRow}>
                <TouchableOpacity
                  onPress={() => updateQty(item.id, item.quantity - 1)}
                  style={[styles.qBtn, { backgroundColor: colors.bg, borderColor: colors.border }]}
                >
                  <Ionicons name="remove" size={16} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.qVal, { color: colors.text }]}>{item.quantity}</Text>
                <TouchableOpacity
                  onPress={() => updateQty(item.id, item.quantity + 1)}
                  style={[styles.qBtn, { backgroundColor: colors.bg, borderColor: colors.border }]}
                >
                  <Ionicons name="add" size={16} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => removeItem(item.id)} style={{ marginLeft: 'auto' }}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        ListFooterComponent={
          <View style={[styles.couponCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.couponTitle, { color: colors.text }]}>Referral / Promo Code</Text>
            <View style={styles.couponRow}>
              <TextInput
                value={couponInput}
                onChangeText={setCouponInput}
                placeholder="Try AQUA10 for 10% off"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                style={[styles.couponInput, { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text }]}
              />
              <TouchableOpacity onPress={handleApply} style={[styles.applyBtn, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Apply</Text>
              </TouchableOpacity>
            </View>
            {appliedCoupon && (
              <TouchableOpacity onPress={clearCoupon} style={{ marginTop: 8 }}>
                <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '700' }}>
                  ✓ {appliedCoupon} applied (tap to remove)
                </Text>
              </TouchableOpacity>
            )}
            {couponMsg ? (
              <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 6 }}>{couponMsg}</Text>
            ) : null}
          </View>
        }
      />

      <View style={[styles.summary, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <View style={styles.sumLine}>
          <Text style={{ color: colors.textMuted }}>Subtotal</Text>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{formatINR(subtotal)}</Text>
        </View>
        {discount > 0 && (
          <View style={styles.sumLine}>
            <Text style={{ color: colors.accent }}>Referral Discount</Text>
            <Text style={{ color: colors.accent, fontWeight: '800' }}>-{formatINR(discount)}</Text>
          </View>
        )}
        <View style={styles.sumLine}>
          <Text style={{ color: colors.textMuted }}>Delivery</Text>
          <Text style={{ color: shipping === 0 ? colors.accent : colors.text, fontWeight: '700' }}>
            {shipping === 0 ? 'FREE' : formatINR(shipping)}
          </Text>
        </View>
        <View style={[styles.sumLine, styles.totalLine, { borderTopColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: 16 }}>Total Payable</Text>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: 19 }}>{formatINR(total)}</Text>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('Checkout')}
          style={[styles.checkoutBtn, { backgroundColor: isApprovedDealer ? colors.dealer : colors.primary }]}
        >
          <Text style={styles.checkoutText}>Proceed to Map & Checkout</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 20, fontWeight: '900' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 10 },
  emptyTitle: { fontSize: 20, fontWeight: '900' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  shopBtn: { marginTop: 10, paddingHorizontal: 26, paddingVertical: 13, borderRadius: 14 },
  row: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  thumb: { width: 78, height: 78, borderRadius: 12, backgroundColor: '#fff' },
  itemName: { fontSize: 13.5, fontWeight: '700' },
  itemPrice: { fontSize: 15, fontWeight: '900', marginTop: 4 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  qBtn: { width: 30, height: 30, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  qVal: { fontWeight: '800', minWidth: 20, textAlign: 'center' },
  couponCard: { borderRadius: 16, borderWidth: 1, padding: 14, marginTop: 6 },
  couponTitle: { fontSize: 13, fontWeight: '800', marginBottom: 8 },
  couponRow: { flexDirection: 'row', gap: 8 },
  couponInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
  applyBtn: { paddingHorizontal: 18, borderRadius: 10, justifyContent: 'center' },
  summary: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, borderTopWidth: 1 },
  sumLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 },
  totalLine: { borderTopWidth: 1, paddingTop: 10, marginTop: 4, marginBottom: 12 },
  checkoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 14 },
  checkoutText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
