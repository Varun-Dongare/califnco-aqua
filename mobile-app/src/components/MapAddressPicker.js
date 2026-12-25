import React, { useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { reverseGeocodeOSM, searchAddressOSM } from '../services/location';

const DEFAULT_COORDS = { lat: 13.0213, lng: 80.2231 }; // Saidapet, Chennai

/**
 * 100% FREE OpenStreetMap + Leaflet interactive map address picker (zero credit card / API key!)
 */
export default function MapAddressPicker({ visible, initialCoords, onConfirm, onClose }) {
  const webRef = useRef(null);
  const start = initialCoords || DEFAULT_COORDS;

  const [coords, setCoords] = useState(start);
  const [address, setAddress] = useState('Tap map or drag pin to pick delivery address');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [locating, setLocating] = useState(false);

  const leafletHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map').setView([${start.lat}, ${start.lng}], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    var marker = L.marker([${start.lat}, ${start.lng}], { draggable: true }).addTo(map);

    function notify(latlng) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ lat: latlng.lat, lng: latlng.lng }));
      }
    }

    marker.on('dragend', function () { notify(marker.getLatLng()); });
    map.on('click', function (e) { marker.setLatLng(e.latlng); notify(e.latlng); });

    window.movePin = function (lat, lng) {
      marker.setLatLng([lat, lng]);
      map.setView([lat, lng], 16);
    };
  </script>
</body>
</html>
  `;

  const updateLocation = async (lat, lng) => {
    setCoords({ lat, lng });
    setAddress('Fetching address from OpenStreetMap...');
    const text = await reverseGeocodeOSM(lat, lng);
    setAddress(text);
  };

  const handleUseGPS = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setAddress('Location permission denied — tap anywhere on the map instead.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;
      webRef.current?.injectJavaScript(`window.movePin(${latitude}, ${longitude}); true;`);
      await updateLocation(latitude, longitude);
    } catch {
      setAddress('Could not read GPS — tap on the map to pin location.');
    } finally {
      setLocating(false);
    }
  };

  const handleSearch = async () => {
    if (!search.trim()) return;
    const found = await searchAddressOSM(search.trim());
    setResults(found);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Pick Delivery Location (OSM)</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchRow}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={handleSearch}
            placeholder="Search area, street, or pincode..."
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
          />
          <TouchableOpacity onPress={handleSearch} style={styles.searchBtn}>
            <Ionicons name="search" size={18} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleUseGPS} style={styles.gpsBtn}>
            {locating ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="locate" size={18} color="#fff" />
            )}
          </TouchableOpacity>
        </View>

        {results.length > 0 && (
          <View style={styles.resultsBox}>
            <FlatList
              data={results}
              keyExtractor={(_, idx) => String(idx)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setResults([]);
                    setSearch('');
                    webRef.current?.injectJavaScript(`window.movePin(${item.lat}, ${item.lng}); true;`);
                    setCoords({ lat: item.lat, lng: item.lng });
                    setAddress(item.label);
                  }}
                  style={styles.resultRow}
                >
                  <Ionicons name="location-outline" size={16} color="#0ea5e9" />
                  <Text style={styles.resultText} numberOfLines={2}>{item.label}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}

        <View style={{ flex: 1 }}>
          <WebView
            ref={webRef}
            originWhitelist={['*']}
            source={{ html: leafletHtml }}
            javaScriptEnabled
            onMessage={(e) => {
              try {
                const p = JSON.parse(e.nativeEvent.data);
                updateLocation(p.lat, p.lng);
              } catch {
                // ignore
              }
            }}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.coordText}>
            📍 {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          </Text>
          <Text style={styles.addrText} numberOfLines={2}>{address}</Text>
          <TouchableOpacity
            onPress={() => onConfirm({ address, coordinates: coords })}
            style={styles.confirmBtn}
          >
            <Text style={styles.confirmText}>Confirm Delivery Pin</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0f172a' },
  header: {
    paddingTop: 46,
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#020617',
  },
  headerTitle: { color: '#fff', fontWeight: '800', fontSize: 16 },
  closeBtn: { padding: 6, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)' },
  searchRow: { flexDirection: 'row', gap: 8, padding: 12, backgroundColor: '#0f172a' },
  searchInput: {
    flex: 1,
    backgroundColor: '#1e293b',
    color: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
  },
  searchBtn: { width: 42, borderRadius: 12, backgroundColor: '#0284c7', alignItems: 'center', justifyContent: 'center' },
  gpsBtn: { width: 42, borderRadius: 12, backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center' },
  resultsBox: { maxHeight: 170, backgroundColor: '#1e293b', marginHorizontal: 12, borderRadius: 12, overflow: 'hidden', marginBottom: 8 },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderBottomWidth: 1, borderBottomColor: '#334155' },
  resultText: { color: '#f1f5f9', fontSize: 12, flex: 1 },
  footer: { padding: 16, backgroundColor: '#020617', borderTopWidth: 1, borderTopColor: '#1e293b' },
  coordText: { color: '#38bdf8', fontSize: 11, fontWeight: '700' },
  addrText: { color: '#e2e8f0', fontSize: 13, marginTop: 4, marginBottom: 12 },
  confirmBtn: { backgroundColor: '#0284c7', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  confirmText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
