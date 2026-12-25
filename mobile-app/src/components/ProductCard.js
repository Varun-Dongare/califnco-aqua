import React, { useRef } from 'react';
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { formatINR } from '../theme/colors';
import { getProductImageSource } from '../data/productImages';

export default function ProductCard({ product, isDealer, onPress, onQuickAdd }) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const displayPrice = isDealer ? product.wholesalePrice : product.price;
  const discountPct = product.mrp > displayPrice
    ? Math.round(((product.mrp - displayPrice) / product.mrp) * 100)
    : 0;

  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, friction: 6 }).start();
  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6 }).start();

  return (
    <Animated.View style={[styles.wrap, { transform: [{ scale }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPress={onPress}
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.imageBox}>
          <Image
            source={getProductImageSource(product.image)}
            style={styles.image}
            resizeMode="contain"
          />
          {discountPct > 0 && (
            <View style={[styles.badge, { backgroundColor: isDealer ? colors.dealer : colors.accent }]}>
              <Text style={styles.badgeText}>{isDealer ? `DEALER -${discountPct}%` : `${discountPct}% OFF`}</Text>
            </View>
          )}
        </View>

        <View style={styles.info}>
          <Text style={[styles.cat, { color: colors.primary }]}>{product.category}</Text>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
            {product.name}
          </Text>

          <View style={styles.ratingRow}>
            <Ionicons name="star" size={12} color="#f59e0b" />
            <Text style={[styles.ratingText, { color: colors.textMuted }]}>
              {product.rating} ({product.reviews})
            </Text>
          </View>

          <View style={styles.priceRow}>
            <View>
              <Text style={[styles.price, { color: isDealer ? colors.dealer : colors.accent }]}>
                {formatINR(displayPrice)}
              </Text>
              <Text style={[styles.mrp, { color: colors.textMuted }]}>
                {isDealer ? `Retail ${formatINR(product.price)}` : formatINR(product.mrp)}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onQuickAdd}
              style={[styles.addBtn, { backgroundColor: isDealer ? colors.dealer : colors.primary }]}
            >
              <Ionicons name="add" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
          {isDealer && (
            <Text style={[styles.moq, { color: colors.dealer }]}>MOQ: {product.moq} units</Text>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, margin: 6 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  imageBox: {
    backgroundColor: '#ffffff',
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '900', letterSpacing: 0.3 },
  info: { padding: 11 },
  cat: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  name: { fontSize: 13, fontWeight: '700', marginTop: 2, minHeight: 35, lineHeight: 17 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  ratingText: { fontSize: 10, fontWeight: '600' },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 8 },
  price: { fontSize: 15, fontWeight: '900' },
  mrp: { fontSize: 10, textDecorationLine: 'line-through' },
  addBtn: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  moq: { fontSize: 10, fontWeight: '700', marginTop: 4 },
});
