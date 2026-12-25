import React, { useRef, useState } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  Text,
  Animated,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ImageLightbox({ visible, source, title, onClose }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [scale, setScale] = useState(1);

  const animateTo = (next) => {
    const clamped = Math.min(3, Math.max(1, next));
    setScale(clamped);
    Animated.spring(scaleAnim, {
      toValue: clamped,
      useNativeDriver: true,
      friction: 6,
    }).start();
  };

  const handleClose = () => {
    animateTo(1);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.topBar}>
          <Text style={styles.title} numberOfLines={1}>{title || 'Product Zoom'}</Text>
          <TouchableOpacity onPress={handleClose} style={styles.iconBtn}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={1}
          onPress={() => animateTo(scale > 1.2 ? 1 : 2.1)}
          style={styles.stage}
        >
          <Animated.View style={[styles.imgCard, { transform: [{ scale: scaleAnim }] }]}>
            <Image source={source} style={styles.image} resizeMode="contain" />
          </Animated.View>
        </TouchableOpacity>

        <View style={styles.controls}>
          <TouchableOpacity onPress={() => animateTo(scale - 0.5)} style={styles.ctrlBtn}>
            <Ionicons name="remove" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.scaleLabel}>{Math.round(scale * 100)}%</Text>
          <TouchableOpacity onPress={() => animateTo(scale + 0.5)} style={styles.ctrlBtn}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => animateTo(1)} style={[styles.ctrlBtn, { paddingHorizontal: 14 }]}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Reset</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.hint}>Tap image to toggle 2× zoom · Use + / − to inspect details</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.96)', justifyContent: 'space-between', paddingVertical: 40 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  title: { color: '#fff', fontWeight: '700', fontSize: 15, flex: 1, marginRight: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 20 },
  imgCard: { width: '92%', aspectRatio: 1, backgroundColor: '#fff', borderRadius: 24, padding: 16, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginBottom: 8 },
  ctrlBtn: { height: 42, minWidth: 42, borderRadius: 21, backgroundColor: 'rgba(14,165,233,0.28)', borderWidth: 1, borderColor: 'rgba(14,165,233,0.5)', alignItems: 'center', justifyContent: 'center' },
  scaleLabel: { color: '#fff', fontWeight: '800', fontSize: 14, minWidth: 52, textAlign: 'center' },
  hint: { color: '#94a3b8', fontSize: 11, textAlign: 'center' },
});
