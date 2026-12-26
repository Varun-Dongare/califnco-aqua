import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  addDoc,
  collection,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { db, isFirebaseConfigured } from '../services/firebase';
import { triggerLocalNotification } from '../services/notifications';

const SERVICE_TYPES = ['Installation', 'Filter Change', 'AMC Renewal', 'Repair / Leakage'];
const SLOTS = ['9:00 AM - 12:00 PM', '12:00 PM - 3:00 PM', '3:00 PM - 6:00 PM'];

export default function ServiceBookingScreen() {
  const { user, profile, demoBookings, setDemoBookings } = useAuth();
  const { colors } = useTheme();

  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [productName, setProductName] = useState('Califnco AquaPure Pro 8L RO+UV+UF+Copper');
  const [date, setDate] = useState('2026-12-28');
  const [timeSlot, setTimeSlot] = useState(SLOTS[0]);
  const [address, setAddress] = useState('Saidapet, Chennai 600015');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user || user.isDemo) {
      setBookings(demoBookings);
      return;
    }
    // Query without orderBy to avoid requiring a composite index; sort client-side.
    const q = query(
      collection(db, 'serviceBookings'),
      where('userId', '==', user.uid)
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
        setBookings(list);
      },
      (err) => console.warn('Service bookings listener error:', err?.message)
    );
  }, [user, demoBookings]);

  const handleBook = async () => {
    if (!address.trim() || !date.trim()) {
      Alert.alert('Missing info', 'Please enter service date and address.');
      return;
    }
    setSubmitting(true);
    const bookingId = `SRV-${Math.floor(1000 + Math.random() * 9000)}`;
    const payload = {
      bookingId,
      userId: user?.uid || 'guest',
      customerName: profile?.name || 'Customer',
      phone: profile?.phone || '+919840123456',
      email: profile?.email || '',
      serviceType,
      productName: productName.trim(),
      preferredDate: date.trim(),
      timeSlot,
      address: address.trim(),
      notes: notes.trim(),
      status: 'Open',
      technician: '',
    };

    try {
      if (isFirebaseConfigured && db && user && !user.isDemo) {
        await addDoc(collection(db, 'serviceBookings'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      } else {
        setDemoBookings((prev) => [{ ...payload, id: bookingId }, ...prev]);
      }
      await triggerLocalNotification(`Service Booked: ${bookingId}`, `${serviceType} scheduled for ${date}.`);
      Alert.alert('Service Booked!', `Ticket ${bookingId} sent live to Admin Service Desk.`);
      setNotes('');
    } catch (err) {
      Alert.alert('Booking failed', err?.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: colors.bg }]} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Service Desk Booking</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>Installation, Filter Change, AMC & Repairs</Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.text }]}>Service Type</Text>
        <View style={styles.chipGrid}>
          {SERVICE_TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setServiceType(t)}
              style={[
                styles.chip,
                {
                  backgroundColor: serviceType === t ? colors.primary : colors.bg,
                  borderColor: serviceType === t ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: serviceType === t ? '#fff' : colors.textMuted }}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Product Model</Text>
        <TextInput
          value={productName}
          onChangeText={setProductName}
          style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
        />

        <Text style={[styles.label, { color: colors.text }]}>Preferred Date (YYYY-MM-DD)</Text>
        <TextInput
          value={date}
          onChangeText={setDate}
          style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
        />

        <Text style={[styles.label, { color: colors.text }]}>Time Slot</Text>
        <View style={styles.chipGrid}>
          {SLOTS.map((s) => (
            <TouchableOpacity
              key={s}
              onPress={() => setTimeSlot(s)}
              style={[
                styles.chip,
                {
                  backgroundColor: timeSlot === s ? colors.accent : colors.bg,
                  borderColor: timeSlot === s ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: timeSlot === s ? '#fff' : colors.textMuted }}>
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Service Address</Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border }]}
        />

        <Text style={[styles.label, { color: colors.text }]}>Issue Notes (Optional)</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="e.g. Low TDS flow, filter alarm beeping"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.bg, borderColor: colors.border, minHeight: 68, textAlignVertical: 'top' }]}
        />

        <TouchableOpacity
          disabled={submitting}
          onPress={handleBook}
          style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: submitting ? 0.6 : 1 }]}
        >
          <Ionicons name="construct" size={18} color="#fff" />
          <Text style={styles.submitText}>{submitting ? 'Submitting...' : 'Confirm Service Booking'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Service Tickets ({bookings.length})</Text>
      {bookings.map((b) => (
        <View key={b.id} style={[styles.ticket, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.primary, fontWeight: '900' }}>{b.bookingId}</Text>
            <Text style={{ color: colors.warning, fontWeight: '800', fontSize: 11, textTransform: 'uppercase' }}>{b.status}</Text>
          </View>
          <Text style={{ color: colors.text, fontWeight: '700', marginTop: 4 }}>{b.serviceType} · {b.productName}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
            {b.preferredDate} · {b.timeSlot}
          </Text>
          {b.technician ? (
            <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '700', marginTop: 4 }}>
              Technician assigned: {b.technician}
            </Text>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingTop: 48, paddingBottom: 14, paddingHorizontal: 16, borderBottomWidth: 1, marginBottom: 14 },
  headerTitle: { fontSize: 20, fontWeight: '900' },
  card: { marginHorizontal: 14, borderRadius: 18, borderWidth: 1, padding: 16 },
  label: { fontSize: 12, fontWeight: '800', marginBottom: 6, marginTop: 10 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13.5 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, paddingVertical: 14, borderRadius: 14 },
  submitText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginHorizontal: 16, marginTop: 22, marginBottom: 10 },
  ticket: { marginHorizontal: 14, borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 10 },
});
