import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView } from 'expo-camera';
import { router } from 'expo-router';
import type { RefObject } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { common } from './common-styles';

type Props = {
  cameraRef: RefObject<CameraView | null>;
  zoom: number;
  touchHandlers: ViewProps; // le pincement pour zoomer
  live: boolean;
  liveText: string;
  onToggleLive: () => void;
  onTakePhoto: () => void;
  onPickGallery: () => void;
};

// L'écran caméra : aperçu, cadre, bouton du mode direct, déclencheur et galerie.
export function CameraScreen(p: Props) {
  return (
    <View style={styles.flex}>
      <CameraView ref={p.cameraRef} style={styles.flex} facing="back" zoom={p.zoom} />
      {/* Zone qui écoute le pincement (derrière les boutons) */}
      <View style={StyleSheet.absoluteFill} {...p.touchHandlers} />

      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.frame} />
        <Text style={styles.hint}>
          {p.live ? "Mode direct : pointez l'oiseau" : "Placez l'oiseau dans le cadre"}
          {p.zoom > 0.02 ? '  ·  zoom ' + (1 + p.zoom * 7).toFixed(1) + '×' : ''}
        </Text>
      </View>

      {/* Bouton du mode direct */}
      <SafeAreaView style={styles.liveTop} edges={['top']} pointerEvents="box-none">
        <Pressable onPress={p.onToggleLive} style={[styles.livePill, p.live && styles.livePillOn]}>
          <Ionicons name={p.live ? 'stop-circle' : 'radio-outline'} size={18} color="#fff" />
          <Text style={common.btnText}>{p.live ? 'Arrêter' : 'Mode direct'}</Text>
        </Pressable>
      </SafeAreaView>

      {/* Résultat en direct */}
      {p.live && p.liveText !== '' && (
        <View style={styles.liveBox} pointerEvents="none">
          <Text style={styles.liveText}>{p.liveText}</Text>
        </View>
      )}

      <SafeAreaView style={styles.controls} edges={['bottom']}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={30} color="#fff" />
        </Pressable>
        <Pressable onPress={p.onTakePhoto} style={styles.shutter} />
        <Pressable onPress={p.onPickGallery} hitSlop={12}>
          <Ionicons name="images-outline" size={30} color="#fff" />
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#000' },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: { width: '88%', aspectRatio: 1, borderWidth: 2, borderColor: '#fff', borderRadius: 24 },
  hint: { color: '#fff', marginTop: 16, fontSize: 14 },
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 16,
  },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#fff',
    borderWidth: 4,
    borderColor: '#ccc',
  },
  liveTop: { position: 'absolute', top: 0, right: 0, padding: 12 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  livePillOn: { backgroundColor: '#c62828' },
  liveBox: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 130,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  liveText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
