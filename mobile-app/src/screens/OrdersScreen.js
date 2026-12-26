import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { db, isFirebaseConfigured } from '../services/firebase';
import { formatINR } from '../theme/colors';

const STATUS_COLOR = {
  'Pending Payment': '#f59e0b',
  Confirmed: '#0ea5e9',
  Packed: '#6366f1',
  Shipped: '#f59e0b',
  Delivered: '#10b981',
  'Payment Failed': '#ef4444',
  'Insufficient Stock': '#e11d48',
  Cancelled: '#ef4444',
};

export default function OrdersScreen() {
  const { user, demoOrders } = useAuth();
  const { colors } = useTheme();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user || user.isDemo) {
      setOrders(demoOrders);
      return;
    }
    // Query without orderBy to avoid requiring a composite index; sort client-side.
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          const ta = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : new Date(a.createdAt || 0).getTime();
          const tb = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : new Date(b.createdAt || 0).getTime();
          return tb - ta;
        });
        setOrders(list);
      },
      (err) => console.warn('Orders listener error:', err?.message)
    );
    return unsub;
  }, [user, demoOrders]);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>My Orders ({orders.length})</Text>
        <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>
          Updates automatically when Admin changes order status
        </Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 100 }}
        renderItem={({ item }) => {
          const badgeColor = STATUS_COLOR[item.status] || '#0ea5e9';
          return (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.topRow}>
                <Text style={[styles.orderId, { color: colors.primary }]}>{item.orderId || item.id}</Text>
                <View style={[styles.badge, { backgroundColor: `${badgeColor}22`, borderColor: badgeColor }]}>
                  <Text style={{ color: badgeColor, fontSize: 10.5, fontWeight: '900', textTransform: 'uppercase' }}>
                    {item.status || 'Confirmed'}
                  </Text>
                </View>
              </View>

              <Text style={[styles.items, { color: colors.text }]} numberOfLines={2}>
                {(item.items || []).map((i) => `${i.quantity}× ${i.name}`).join(', ')}
              </Text>

              <View style={styles.metaRow}>
                <View>
                  <Text style={{ fontSize: 10.5, color: colors.textMuted }}>Razorpay ID</Text>
                  <Text style={{ fontSize: 11, color: colors.text, fontWeight: '700' }}>
                    {item.razorpayPaymentId || '—'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 10.5, color: colors.textMuted }}>
                    {item.paymentStatus === 'Paid' ? 'Total Paid' : `Amount (${item.paymentStatus || 'Pending'})`}
                  </Text>
                  <Text style={{ fontSize: 16, color: item.paymentStatus === 'Paid' ? colors.accent : colors.warning, fontWeight: '900' }}>
                    {formatINR(item.totalAmount)}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={52} color={colors.textMuted} />
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>No orders yet</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12.5, textAlign: 'center' }}>
              Place your first order via Razorpay Checkout to track it live here.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 20, fontWeight: '900' },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontWeight: '900', fontSize: 14 },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  items: { fontSize: 13, fontWeight: '600', marginTop: 8, lineHeight: 18 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12 },
  empty: { alignItems: 'center', paddingTop: 90, gap: 8, paddingHorizontal: 30 },
});
