import React, { useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useProducts } from '../contexts/ProductContext';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useTheme } from '../contexts/ThemeContext';
import ProductCard from '../components/ProductCard';

const CATEGORIES = ['All', 'Purifiers', 'Dispensers', 'Pumps', 'Filters', 'Spares'];

export default function CatalogScreen({ navigation }) {
  const { products, syncedFromCloud } = useProducts();
  const { isApprovedDealer, profile } = useAuth();
  const { addItem } = useCart();
  const { colors, isDark, toggleTheme } = useTheme();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('featured'); // featured | low | high
  const [toast, setToast] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      const okCat = category === 'All' || p.category === category;
      const okQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        String(p.sku || '').toLowerCase().includes(q);
      return okCat && okQ;
    });

    if (sortBy === 'low') {
      list = [...list].sort(
        (a, b) =>
          (isApprovedDealer ? a.wholesalePrice : a.price) -
          (isApprovedDealer ? b.wholesalePrice : b.price)
      );
    } else if (sortBy === 'high') {
      list = [...list].sort(
        (a, b) =>
          (isApprovedDealer ? b.wholesalePrice : b.price) -
          (isApprovedDealer ? a.wholesalePrice : a.price)
      );
    }
    return list;
  }, [products, category, query, sortBy, isApprovedDealer]);

  const handleQuickAdd = (product) => {
    const qty = isApprovedDealer ? product.moq || 1 : 1;
    const price = isApprovedDealer ? product.wholesalePrice : product.price;
    addItem(product, qty, price);
    setToast(`Added ${qty}× ${product.name.slice(0, 22)}...`);
    setTimeout(() => setToast(''), 2000);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.greeting, { color: colors.textMuted }]}>
              {isApprovedDealer ? '🏢 WHOLESALE DEALER PORTAL' : `Hello, ${profile?.name?.split(' ')[0] || 'Guest'} 👋`}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>
              Califnco Aqua <Text style={{ color: isApprovedDealer ? colors.dealer : colors.primary, fontSize: 14 }}>({filtered.length})</Text>
            </Text>
          </View>
          <View style={styles.headerActions}>
            {syncedFromCloud && (
              <View style={[styles.livePill, { backgroundColor: colors.accentSoft }]}>
                <View style={[styles.dot, { backgroundColor: colors.accent }]} />
                <Text style={[styles.liveText, { color: colors.accent }]}>LIVE</Text>
              </View>
            )}
            <TouchableOpacity
              onPress={toggleTheme}
              style={[styles.iconBtn, { backgroundColor: colors.bg, borderColor: colors.border }]}
            >
              <Ionicons name={isDark ? 'sunny' : 'moon'} size={18} color={isDark ? '#fbbf24' : colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Dealer Savings Banner */}
        {isApprovedDealer && (
          <View style={[styles.dealerBanner, { backgroundColor: colors.dealerSoft, borderColor: colors.dealer }]}>
            <Ionicons name="pricetag" size={15} color={colors.dealer} />
            <Text style={[styles.dealerBannerText, { color: colors.dealer }]}>
              Wholesale prices active — Save 25–40% on bulk MOQ orders!
            </Text>
          </View>
        )}

        {/* Search */}
        <View style={[styles.searchBox, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search purifiers, pumps, RO membrane, spares..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Categories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CATEGORIES.map((c) => {
            const active = category === c;
            return (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? isApprovedDealer
                        ? colors.dealer
                        : colors.primary
                      : colors.bg,
                    borderColor: active ? 'transparent' : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? '#fff' : colors.textMuted }]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            onPress={() => setSortBy((s) => (s === 'featured' ? 'low' : s === 'low' ? 'high' : 'featured'))}
            style={[styles.chip, { backgroundColor: colors.bg, borderColor: colors.border }]}
          >
            <Text style={[styles.chipText, { color: colors.text }]}>
              Sort: {sortBy === 'featured' ? 'Featured' : sortBy === 'low' ? '₹ Low' : '₹ High'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Catalog Grid */}
      <FlatList
        data={filtered}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 6, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            isDealer={isApprovedDealer}
            onPress={() => navigation.navigate('ProductDetail', { product: item })}
            onQuickAdd={() => handleQuickAdd(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="water-outline" size={44} color={colors.textMuted} />
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>No matching products found.</Text>
          </View>
        }
      />

      {toast ? (
        <View style={[styles.toast, { backgroundColor: colors.accent }]}>
          <Ionicons name="checkmark-circle" size={16} color="#fff" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingTop: 46, paddingHorizontal: 14, paddingBottom: 12, borderBottomWidth: 1 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  greeting: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  title: { fontSize: 22, fontWeight: '900' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  liveText: { fontSize: 10, fontWeight: '900' },
  iconBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dealerBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  dealerBannerText: { fontSize: 11, fontWeight: '800', flex: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 13, borderWidth: 1, height: 42 },
  searchInput: { flex: 1, fontSize: 13 },
  chips: { gap: 8, paddingTop: 10, paddingBottom: 2 },
  chip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '700' },
  empty: { paddingVertical: 80, alignItems: 'center', gap: 10 },
  emptyText: { fontSize: 14, fontWeight: '600' },
  toast: { position: 'absolute', bottom: 20, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, elevation: 6 },
  toastText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
