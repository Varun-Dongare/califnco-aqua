import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useTheme } from '../contexts/ThemeContext';
import { formatINR } from '../theme/colors';
import { getProductImageSource } from '../data/productImages';
import ImageLightbox from '../components/ImageLightbox';

export default function ProductDetailScreen({ route, navigation }) {
  const { product } = route.params;
  const { isApprovedDealer, profile } = useAuth();
  const { addItem } = useCart();
  const { colors } = useTheme();

  const unitPrice = isApprovedDealer ? product.wholesalePrice : product.price;
  const minQty = isApprovedDealer ? product.moq || 1 : 1;
  const [qty, setQty] = useState(minQty);
  const [zoomOpen, setZoomOpen] = useState(false);

  const imgSrc = getProductImageSource(product.image);
  const savings = (product.mrp - unitPrice) * qty;

  const handleShare = async () => {
    await Share.share({
      message: `Check out ${product.name} at ${formatINR(unitPrice)} on Califnco Aqua! Use my referral code ${profile?.referralCode || 'AQUA10'} for an extra discount.`,
    });
  };

  const handleAddToCart = () => {
    addItem(product, qty, unitPrice);
    Alert.alert('Added to Cart', `${qty}× ${product.name} added!`, [
      { text: 'Keep Shopping' },
      { text: 'Go to Cart', onPress: () => navigation.navigate('MainTabs', { screen: 'CartTab' }) },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Image stage with tap-to-zoom lightbox */}
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={() => setZoomOpen(true)}
          style={styles.imgStage}
        >
          <Image source={imgSrc} style={styles.img} resizeMode="contain" />
          <View style={styles.zoomHint}>
            <Ionicons name="expand" size={14} color="#fff" />
            <Text style={styles.zoomHintText}>Tap to Zoom</Text>
          </View>
          <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
            <Ionicons name="share-social" size={18} color="#0f172a" />
          </TouchableOpacity>
        </TouchableOpacity>

        <View style={[styles.body, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.metaRow}>
            <View style={[styles.catBadge, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.catText, { color: colors.primary }]}>{product.category}</Text>
            </View>
            <Text style={[styles.sku, { color: colors.textMuted }]}>{product.sku}</Text>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={13} color="#f59e0b" />
              <Text style={[styles.ratingNum, { color: colors.text }]}>{product.rating}</Text>
            </View>
          </View>

          <Text style={[styles.name, { color: colors.text }]}>{product.name}</Text>

          <View style={styles.priceBox}>
            <Text style={[styles.price, { color: isApprovedDealer ? colors.dealer : colors.accent }]}>
              {formatINR(unitPrice)}
            </Text>
            <Text style={[styles.mrp, { color: colors.textMuted }]}>{formatINR(product.mrp)}</Text>
            <View style={[styles.savePill, { backgroundColor: isApprovedDealer ? colors.dealerSoft : colors.accentSoft }]}>
              <Text style={[styles.saveText, { color: isApprovedDealer ? colors.dealer : colors.accent }]}>
                {isApprovedDealer ? `WHOLESALE (Retail ${formatINR(product.price)})` : `Save ${formatINR(product.mrp - unitPrice)}`}
              </Text>
            </View>
          </View>

          <Text style={[styles.desc, { color: colors.textMuted }]}>{product.description}</Text>

          {/* Quantity / Dealer Bulk Presets */}
          <View style={[styles.qtySection, { backgroundColor: colors.bg, borderColor: colors.border }]}>
            <View style={styles.qtyHeader}>
              <Text style={[styles.qtyLabel, { color: colors.text }]}>
                {isApprovedDealer ? `Bulk Quantity (MOQ: ${minQty})` : 'Quantity'}
              </Text>
              <View style={styles.stepper}>
                <TouchableOpacity
                  onPress={() => setQty((q) => Math.max(minQty, q - 1))}
                  style={[styles.stepBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Ionicons name="remove" size={18} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.qtyVal, { color: colors.text }]}>{qty}</Text>
                <TouchableOpacity
                  onPress={() => setQty((q) => Math.min(product.stock || 99, q + 1))}
                  style={[styles.stepBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Ionicons name="add" size={18} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>

            {isApprovedDealer && (
              <View style={styles.presetRow}>
                {[5, 10, 25, 50].map((preset) => (
                  <TouchableOpacity
                    key={preset}
                    onPress={() => setQty(Math.max(minQty, preset))}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: qty === preset ? colors.dealer : colors.surface,
                        borderColor: colors.dealer,
                      },
                    ]}
                  >
                    <Text style={{ fontWeight: '800', fontSize: 12, color: qty === preset ? '#fff' : colors.dealer }}>
                      {preset} units
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Specifications */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Specifications</Text>
          <View style={[styles.specsTable, { borderColor: colors.border }]}>
            {Object.entries(product.specs || {}).map(([k, v], idx) => (
              <View
                key={k}
                style={[
                  styles.specRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                ]}
              >
                <Text style={[styles.specKey, { color: colors.textMuted }]}>{k}</Text>
                <Text style={[styles.specVal, { color: colors.text }]}>{String(v)}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View style={[styles.stickyBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <View>
          <Text style={[styles.totalLabel, { color: colors.textMuted }]}>Total ({qty} unit{qty > 1 ? 's' : ''})</Text>
          <Text style={[styles.totalVal, { color: colors.text }]}>{formatINR(unitPrice * qty)}</Text>
          {savings > 0 && (
            <Text style={{ fontSize: 10, color: colors.accent, fontWeight: '700' }}>You save {formatINR(savings)}</Text>
          )}
        </View>
        <TouchableOpacity
          onPress={handleAddToCart}
          style={[styles.ctaBtn, { backgroundColor: isApprovedDealer ? colors.dealer : colors.primary }]}
        >
          <Ionicons name="cart" size={18} color="#fff" />
          <Text style={styles.ctaText}>Add to Cart</Text>
        </TouchableOpacity>
      </View>

      <ImageLightbox
        visible={zoomOpen}
        source={imgSrc}
        title={product.name}
        onClose={() => setZoomOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  imgStage: { backgroundColor: '#ffffff', height: 290, alignItems: 'center', justifyContent: 'center', padding: 24, position: 'relative' },
  img: { width: '100%', height: '100%' },
  zoomHint: { position: 'absolute', bottom: 14, left: 16, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(15,23,42,0.78)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  zoomHintText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  shareBtn: { position: 'absolute', top: 14, right: 16, width: 38, height: 38, borderRadius: 19, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  body: { borderTopLeftRadius: 26, borderTopRightRadius: 26, marginTop: -16, padding: 20, borderTopWidth: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  catText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  sku: { fontSize: 11, fontWeight: '600', flex: 1 },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingNum: { fontSize: 13, fontWeight: '800' },
  name: { fontSize: 20, fontWeight: '900', marginTop: 10, lineHeight: 26 },
  priceBox: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  price: { fontSize: 26, fontWeight: '900' },
  mrp: { fontSize: 15, textDecorationLine: 'line-through' },
  savePill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  saveText: { fontSize: 10, fontWeight: '800' },
  desc: { fontSize: 13.5, lineHeight: 20, marginTop: 14 },
  qtySection: { marginTop: 18, padding: 14, borderRadius: 16, borderWidth: 1 },
  qtyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  qtyLabel: { fontWeight: '800', fontSize: 13 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  qtyVal: { fontWeight: '900', fontSize: 16, minWidth: 26, textAlign: 'center' },
  presetRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  presetChip: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  specsTable: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  specRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 11 },
  specKey: { fontSize: 12.5, fontWeight: '600' },
  specVal: { fontSize: 12.5, fontWeight: '800' },
  stickyBar: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, paddingHorizontal: 18, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { fontSize: 11, fontWeight: '600' },
  totalVal: { fontSize: 20, fontWeight: '900' },
  ctaBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 26, paddingVertical: 14, borderRadius: 14 },
  ctaText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
