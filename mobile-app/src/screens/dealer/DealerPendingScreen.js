import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

export default function DealerPendingScreen() {
  const { profile, logout } = useAuth();
  const { colors } = useTheme();
  const rejected = profile?.dealerStatus === 'rejected';

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.iconWrap, { backgroundColor: rejected ? colors.dangerSoft : colors.warningSoft }]}>
          <Ionicons
            name={rejected ? 'close-circle' : 'time'}
            size={48}
            color={rejected ? colors.danger : colors.warning}
          />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>
          {rejected ? 'Dealer Application Declined' : 'Dealer Approval Pending'}
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {rejected
            ? `Hi ${profile?.name}, your dealer application for ${profile?.businessName} was not approved. Please reach out to Califnco support.`
            : `Hi ${profile?.name}! Your wholesale account for "${profile?.businessName || 'your business'}" is being verified by Admin. This screen unlocks automatically the instant you are approved — no restart needed!`}
        </Text>

        <View style={[styles.meta, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <Text style={[styles.metaRow, { color: colors.textMuted }]}>
            Email: <Text style={{ color: colors.text, fontWeight: '700' }}>{profile?.email}</Text>
          </Text>
          <Text style={[styles.metaRow, { color: colors.textMuted }]}>
            GST: <Text style={{ color: colors.text, fontWeight: '700' }}>{profile?.gstNumber || 'Not Provided'}</Text>
          </Text>
          <Text style={[styles.metaRow, { color: colors.textMuted }]}>
            Status: <Text style={{ color: rejected ? colors.danger : colors.warning, fontWeight: '800', textTransform: 'uppercase' }}>{profile?.dealerStatus || 'pending'}</Text>
          </Text>
        </View>

        <TouchableOpacity onPress={logout} style={[styles.btn, { backgroundColor: colors.primary }]}>
          <Text style={styles.btnText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 22 },
  card: { borderRadius: 24, borderWidth: 1, padding: 26, alignItems: 'center' },
  iconWrap: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  title: { fontSize: 21, fontWeight: '900', textAlign: 'center' },
  sub: { fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 10 },
  meta: { width: '100%', borderRadius: 14, borderWidth: 1, padding: 14, marginTop: 20, gap: 6 },
  metaRow: { fontSize: 12 },
  btn: { marginTop: 22, width: '100%', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
