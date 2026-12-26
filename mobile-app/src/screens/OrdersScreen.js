import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { collection, getDocs, onSnapshot, query, where } from 'firebase/firestore';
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

const TRACK_STEPS = ['Confirmed', 'Packed', 'Shipped', 'Delivered'];

function toMs(val) {
  if (!val) return 0;
  if (typeof val?.toMillis === 'function') return val.toMillis();
  if (typeof val?.seconds === 'number') return val.seconds * 1000;
  const t = new Date(val).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function sortOrdersDesc(list) {
  return [...list].sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
}

export default function OrdersScreen() {
  const { user, demoOrders } = useAuth();
  const { colors } = useTheme();
  const [orders, setOrders] = useState([]);
  const [syncError, setSyncError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadOnce = async () => {
    if (!isFirebaseConfigured || !db || !user || user.isDemo) {
      setOrders(demoOrders);
      return;
    }
    setRefreshing(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'orders'), where('userId', '==', user.uid))
      );
      setOrders(sortOrdersDesc(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
      setSyncError('');
    } catch (err) {
      setSyncError(err?.message || 'Could not load orders.');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user || user.isDemo) {
      setOrders(demoOrders);
      return;
    }
    // Query without orderBy so no composite index is required; sort client-side.
    const q = query(collection(db, 'orders'), where('userId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setOrders(sortOrdersDesc(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
        setSyncError('');
      },
      (err) => {
        console.warn('Orders listener error:', err?.message);
        setSyncError(err?.message || 'Live sync error. Pull down to retry.');
      }
    );
    return unsub;
  }, [user, demoOrders]);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>My Orders ({orders.length})</Text>
        <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>
          Live tracking · Updates automatically when Admin changes status
        </Text>
      </View>

      {syncError ? (
        <View style={[styles.errBox, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
          <Ionicons name="warning-outline" size={16} color={colors.danger} />
          <Text style={{ color: colors.danger, fontSize: 12, flex: 1, fontWeight: '600' }}>{syncError}</Text>
        </View>
      ) : null}

      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 14, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadOnce} tintColor={colors.primary} />
        }
        renderItem={({ item }) => {
          const badgeColor = STATUS_COLOR[item.status] || '#0ea5e9';
          const stepIndex = TRACK_STEPS.indexOf(item.status);
          const showStepper = stepIndex >= 0;

          return (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.topRow}>
                <Text style={[styles.orderId, { color: colors.primary }]}>{item.orderId || item.id}</Text>
                <View style={[styles.badge, { backgroundColor: `${badgeColor}22`, borderColor: badgeColor }]}>
                  <Text style={{ color: badgeColor, fontSize: 10.5, fontWeight: '900', textTransform: 'uppercase' }}>
                    {item.status || 'Pending Payment'}
                  </Text>
                </View>
              </View>

              <Text style={[styles.items, { color: colors.text }]} numberOfLines={2}>
                {(item.items || []).map((i) => `${i.quantity}× ${i.name}`).join(', ')}
              </Text>

              {showStepper && (
                <View style={styles.stepper}>
                  {TRACK_STEPS.map((step, idx) => {
                    const done = idx <= stepIndex;
                    return (
                      <View key={step} style={styles.stepCol}>
                        <View style={styles.stepTrackRow}>
                          <View
                            style={[
                              styles.stepLine,
                              { backgroundColor: idx === 0 ? 'transparent' : done ? colors.accent : colors.border },
                            ]}
                          />
                          <View
                            style={[
                              styles.stepDot,
                              { backgroundColor: done ? colors.accent : colors.border },
                            ]}
                          />
                          <View
                            style={[
                              styles.stepLine,
                              {
                                backgroundColor:
                                  idx === TRACK_STEPS.length - 1
                                    ? 'transparent'
                                    : idx < stepIndex
                                    ? colors.accent
                                    : colors.border,
                              },
                            ]}
                          />
                        </View>
                        <Text
                          style={{
                            fontSize: 9.5,
                            fontWeight: done ? '800' : '600',
                            color: done ? colors.accent : colors.textMuted,
                            marginTop: 4,
                          }}
                        >
                          {step}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}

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
                  <Text
                    style={{
                      fontSize: 16,
                      color: item.paymentStatus === 'Paid' ? colors.accent : colors.warning,
                      fontWeight: '900',
                    }}
                  >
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
              Place your first order via Razorpay Checkout to track it live here. Pull down to refresh.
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
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 14,
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontWeight: '900', fontSize: 14 },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  items: { fontSize: 13, fontWeight: '600', marginTop: 8, lineHeight: 18 },
  stepper: { flexDirection: 'row', marginTop: 12, marginBottom: 4 },
  stepCol: { flex: 1, alignItems: 'center' },
  stepTrackRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  stepLine: { flex: 1, height: 2 },
  stepDot: { width: 10, height: 10, borderRadius: 5 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12 },
  empty: { alignItems: 'center', paddingTop: 90, gap: 8, paddingHorizontal: 30 },
});
