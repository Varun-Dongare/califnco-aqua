import React, { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { db, isFirebaseConfigured } from '../services/firebase';
import { formatINR } from '../theme/colors';

export default function ProfileScreen() {
  const { user, profile, isApprovedDealer, logout } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user || user.isDemo) return;
    // Query without orderBy to avoid requiring a composite index; sort client-side.
    const q = query(
      collection(db, 'notifications'),
      where('userId', 'in', [user.uid, 'all'])
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          const ta = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : new Date(a.createdAt || 0).getTime();
          const tb = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : new Date(b.createdAt || 0).getTime();
          return tb - ta;
        });
        setAlerts(list);
      },
      (err) => console.warn('Notifications listener error:', err?.message)
    );
  }, [user]);

  const refCode = profile?.referralCode || 'AQUA10';
  const handleShareReferral = async () => {
    await Share.share({
      message: `Get pure drinking water with Califnco Aqua! Use my referral code ${refCode} at checkout for ₹200 off your first order!`,
    });
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bg }]} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={[styles.hero, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: isApprovedDealer ? colors.dealer : colors.primary }]}>
          <Text style={styles.avatarText}>{(profile?.name || 'C').slice(0, 1).toUpperCase()}</Text>
        </View>
        <Text style={[styles.name, { color: colors.text }]}>{profile?.businessName || profile?.name}</Text>
        <Text style={[styles.email, { color: colors.textMuted }]}>{profile?.email}</Text>
        <View style={[styles.rolePill, { backgroundColor: isApprovedDealer ? colors.dealerSoft : colors.primarySoft }]}>
          <Text style={{ fontSize: 11, fontWeight: '900', color: isApprovedDealer ? colors.dealer : colors.primary, textTransform: 'uppercase' }}>
            {isApprovedDealer ? 'Verified Dealer · Wholesale Active' : 'Customer Account'}
          </Text>
        </View>
      </View>

      {/* Referral System (+5 Bonus) */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.cardTitle, { color: colors.text }]}>🎁 Refer & Earn ₹200</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Share code with friends for instant credits</Text>
          </View>
          <Text style={{ fontSize: 18, fontWeight: '900', color: colors.accent }}>
            {formatINR(profile?.referralCredits ?? 0)}
          </Text>
        </View>

        <View style={[styles.codeBox, { backgroundColor: colors.bg, borderColor: colors.primary }]}>
          <Text style={{ color: colors.primary, fontWeight: '900', fontSize: 18, letterSpacing: 2 }}>{refCode}</Text>
          <TouchableOpacity onPress={handleShareReferral} style={[styles.shareBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="share-social" size={16} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Preferences */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name={isDark ? 'moon' : 'sunny'} size={20} color={isDark ? '#fbbf24' : colors.primary} />
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>Dark Mode</Text>
          </View>
          <Switch value={isDark} onValueChange={toggleTheme} trackColor={{ true: colors.primary }} />
        </View>
      </View>

      {/* Recent Push Alerts */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text, marginBottom: 8 }]}>🔔 Recent Alerts ({alerts.length})</Text>
        {alerts.slice(0, 5).map((a) => (
          <View key={a.id} style={[styles.alertItem, { borderTopColor: colors.border }]}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12.5 }}>{a.title}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 11.5, marginTop: 2 }}>{a.body}</Text>
          </View>
        ))}
        {alerts.length === 0 && (
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            Order updates, dealer approvals & Admin broadcasts will appear live here.
          </Text>
        )}
      </View>

      <TouchableOpacity onPress={logout} style={[styles.logoutBtn, { borderColor: colors.danger }]}>
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 14 }}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { paddingTop: 54, paddingBottom: 22, alignItems: 'center', borderBottomWidth: 1, marginBottom: 14 },
  avatar: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: '900' },
  name: { fontSize: 20, fontWeight: '900' },
  email: { fontSize: 12.5, marginTop: 2 },
  rolePill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, marginTop: 10 },
  card: { marginHorizontal: 14, marginBottom: 12, borderRadius: 16, borderWidth: 1, padding: 16 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  codeBox: { marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  alertItem: { paddingVertical: 9, borderTopWidth: 1 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 14, marginTop: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5 },
});
