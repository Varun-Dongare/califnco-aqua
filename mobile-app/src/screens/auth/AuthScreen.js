import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { isFirebaseConfigured } from '../../services/firebase';

export default function AuthScreen() {
  const { signIn, signUp, enterDemo } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [role, setRole] = useState('customer'); // 'customer' | 'dealer'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [city, setCity] = useState('Chennai');
  const [referredBy, setReferredBy] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    if (mode === 'register' && (!name.trim() || !phone.trim())) {
      Alert.alert('Missing fields', 'Please enter your full name and phone number.');
      return;
    }
    if (mode === 'register' && role === 'dealer' && !businessName.trim()) {
      Alert.alert('Business name required', 'Enter your dealership/shop name for admin verification.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await signUp({
          email,
          password,
          name,
          phone,
          role,
          businessName,
          gstNumber,
          city,
          referredBy,
        });
        if (role === 'dealer') {
          Alert.alert('Submitted for Approval', 'Your Dealer account is pending Admin approval.');
        }
      }
    } catch (err) {
      Alert.alert('Auth Error', err?.message || 'Could not authenticate.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <View style={[styles.logo, { backgroundColor: colors.primary }]}>
              <Ionicons name="water" size={26} color="#fff" />
            </View>
            <View>
              <Text style={[styles.brandName, { color: colors.text }]}>Califnco Aqua</Text>
              <Text style={[styles.brandSub, { color: colors.primary }]}>Purifiers · Dispensers · Spares</Text>
            </View>
          </View>
          <TouchableOpacity onPress={toggleTheme} style={[styles.themeBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name={isDark ? 'sunny' : 'moon'} size={18} color={isDark ? '#fbbf24' : colors.text} />
          </TouchableOpacity>
        </View>

        {!isFirebaseConfigured && (
          <View style={[styles.banner, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
            <Ionicons name="warning-outline" size={18} color={colors.warning} />
            <Text style={[styles.bannerText, { color: colors.text }]}>
              Firebase keys not set in <Text style={{ fontWeight: '800' }}>.env</Text>. Use Demo Preview below or add your Spark keys.
            </Text>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.segmented, { backgroundColor: colors.bg }]}>
            {['login', 'register'].map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setMode(m)}
                style={[styles.segBtn, mode === m && { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.segText, { color: mode === m ? '#fff' : colors.textMuted }]}>
                  {m === 'login' ? 'Sign In' : 'Create Account'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {mode === 'register' && (
            <View style={styles.roleRow}>
              <TouchableOpacity
                onPress={() => setRole('customer')}
                style={[
                  styles.roleChip,
                  {
                    borderColor: role === 'customer' ? colors.primary : colors.border,
                    backgroundColor: role === 'customer' ? colors.primarySoft : 'transparent',
                  },
                ]}
              >
                <Ionicons name="person" size={16} color={role === 'customer' ? colors.primary : colors.textMuted} />
                <Text style={[styles.roleText, { color: role === 'customer' ? colors.primary : colors.textMuted }]}>Customer</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setRole('dealer')}
                style={[
                  styles.roleChip,
                  {
                    borderColor: role === 'dealer' ? colors.dealer : colors.border,
                    backgroundColor: role === 'dealer' ? colors.dealerSoft : 'transparent',
                  },
                ]}
              >
                <Ionicons name="business" size={16} color={role === 'dealer' ? colors.dealer : colors.textMuted} />
                <Text style={[styles.roleText, { color: role === 'dealer' ? colors.dealer : colors.textMuted }]}>Dealer (Wholesale)</Text>
              </TouchableOpacity>
            </View>
          )}

          {mode === 'register' && (
            <>
              <TextInput
                placeholder="Full Name"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
              />
              <TextInput
                placeholder="Phone (+91...)"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
              />
              {role === 'dealer' && (
                <>
                  <TextInput
                    placeholder="Business / Agency Name *"
                    placeholderTextColor={colors.textMuted}
                    value={businessName}
                    onChangeText={setBusinessName}
                    style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.dealer }]}
                  />
                  <TextInput
                    placeholder="GST Number (Optional)"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="characters"
                    value={gstNumber}
                    onChangeText={setGstNumber}
                    style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
                  />
                  <TextInput
                    placeholder="City"
                    placeholderTextColor={colors.textMuted}
                    value={city}
                    onChangeText={setCity}
                    style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
                  />
                </>
              )}
              {role === 'customer' && (
                <TextInput
                  placeholder="Referral Code (Optional — get ₹200)"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                  value={referredBy}
                  onChangeText={setReferredBy}
                  style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
                />
              )}
            </>
          )}

          <TextInput
            placeholder="Email Address"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
          />
          <TextInput
            placeholder="Password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
          />

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={busy}
            style={[
              styles.submitBtn,
              { backgroundColor: role === 'dealer' && mode === 'register' ? colors.dealer : colors.primary, opacity: busy ? 0.6 : 1 },
            ]}
          >
            <Text style={styles.submitText}>
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : role === 'dealer' ? 'Apply as Dealer' : 'Create Customer Account'}
            </Text>
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerLabel, { color: colors.textMuted }]}>Quick Preview</Text>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              onPress={() => enterDemo('customer')}
              style={[styles.demoBtn, { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}
            >
              <Text style={[styles.demoText, { color: colors.primary }]}>Demo Customer</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => enterDemo('dealer')}
              style={[styles.demoBtn, { borderColor: colors.dealer, backgroundColor: colors.dealerSoft }]}
            >
              <Text style={[styles.demoText, { color: colors.dealer }]}>Demo Dealer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingTop: 50 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontSize: 22, fontWeight: '900' },
  brandSub: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  themeBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, marginBottom: 16 },
  bannerText: { fontSize: 12, flex: 1, lineHeight: 17 },
  card: { borderRadius: 24, borderWidth: 1, padding: 20 },
  segmented: { flexDirection: 'row', borderRadius: 14, padding: 4, marginBottom: 16 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center' },
  segText: { fontWeight: '800', fontSize: 13 },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  roleChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5 },
  roleText: { fontWeight: '800', fontSize: 12 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, marginBottom: 12 },
  submitBtn: { paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginTop: 4 },
  submitText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  line: { flex: 1, height: 1 },
  dividerLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  demoBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  demoText: { fontWeight: '800', fontSize: 12 },
});
