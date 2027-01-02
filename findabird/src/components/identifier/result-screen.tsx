import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { displayName, findBird } from '@/lib/utils/bird-lookup';
import type { Result } from '@/lib/utils/identify-model';

import { common } from './common-styles';
import { SpeciesPicker } from './species-picker';

type Props = {
  photoUri: string;
  results: Result[];
  loading: boolean;
  saved: boolean;
  correctedTo: string | null;
  onReset: () => void;
  onSave: (birdId: string, score: number) => void;
  onCorrect: (bird: { id_oiseau: string; nom_oiseau: string }) => void;
};

// Écran après la photo : résultats, ajout au carnet, correction de l'espèce.
export function ResultScreen(p: Props) {
  const [picking, setPicking] = useState(false);
  const best = p.results[0];
  const bestBird = best ? findBird(best.species) : undefined;

  return (
    <SafeAreaView style={styles.screen}>
      {/* La croix permet de reprendre une photo à tout moment, sans rien décider */}
      <View style={styles.previewBox}>
        <Image source={{ uri: p.photoUri }} style={styles.preview} />
        <Pressable onPress={p.onReset} hitSlop={12} style={styles.close}>
          <Ionicons name="close" size={24} color="#fff" />
        </Pressable>
      </View>

      {p.loading && <ActivityIndicator size="large" />}

      {!p.loading && best && (
        <View style={styles.card}>
          {best.score < 0.5 && (
            <Text style={styles.warning}>Je ne suis pas sûr. Essayez une photo plus nette ou plus proche.</Text>
          )}
          {p.results.map((r) => (
            <Text key={r.species} style={styles.line}>
              {displayName(r.species)} : {(r.score * 100).toFixed(0)} %
            </Text>
          ))}
        </View>
      )}

      {!p.loading && p.saved && (
        <Text style={styles.line}>
          {p.correctedTo ? '✓ Corrigé : ' + p.correctedTo + '. Merci !' : '✓ Ajouté à votre carnet'}
        </Text>
      )}

      {!p.loading && !p.saved && best && bestBird && (
        <Pressable style={common.btn} onPress={() => p.onSave(bestBird.id_oiseau, best.score)}>
          <Text style={common.btnText}>Ajouter à mon carnet</Text>
        </Pressable>
      )}

      {!p.loading && !p.correctedTo && (
        <Pressable style={styles.btnLight} onPress={() => setPicking(true)}>
          <Text style={styles.btnLightText}>Ce n'est pas la bonne espèce</Text>
        </Pressable>
      )}

      <SpeciesPicker
        visible={picking}
        onClose={() => setPicking(false)}
        onChoose={(bird) => {
          setPicking(false);
          p.onCorrect(bird);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, gap: 16, backgroundColor: '#fff' },
  previewBox: { flex: 1, minHeight: 120 }, // la photo prend la place qui reste : rien ne dépasse de l'écran
  preview: { width: '100%', height: '100%', borderRadius: 20 },
  close: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { padding: 16, borderRadius: 16, gap: 6, backgroundColor: 'rgba(128,128,128,0.15)' },
  warning: { fontWeight: '600', marginBottom: 6, color: '#000' },
  line: { fontSize: 17, color: '#000' },
  btnLight: { borderWidth: 1.5, borderColor: '#2e7d32', padding: 12, borderRadius: 14, alignItems: 'center' },
  btnLightText: { color: '#2e7d32', fontWeight: '700', fontSize: 15 },
});
