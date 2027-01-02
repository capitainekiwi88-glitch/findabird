import { StyleSheet, Text, View } from 'react-native';

import { BirdAvatar } from '@/components/ui/bird-avatar';
import { useColors } from '@/hooks/use-color-scheme';
import type { Bird } from '@/lib/data/types';

type Props = { text: string; birds: Bird[]; goal: number };

export function ChallengeCard({ text, birds, goal }: Props) {
  const colors = useColors();
  const missing = Math.max(goal - birds.length, 0);
  return (
    <View style={[styles.card, { backgroundColor: colors.accent }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.onAccent }]}>Défi de la semaine</Text>
        <Text style={[styles.count, { color: colors.onAccent }]}>
          {birds.length} / {goal}
        </Text>
      </View>
      <Text style={[styles.text, { color: colors.onAccent }]}>{text}</Text>

      <View style={styles.tiles}>
        {/* Une tuile par espèce déjà vue */}
        {birds.map((bird) => (
          <View key={bird.id_oiseau} style={styles.tile}>
            <BirdAvatar colors={bird.couleurs_oiseau} size={42} />
          </View>
        ))}
        {/* Une tuile « ? » par espèce qui reste à trouver */}
        {Array.from({ length: missing }, (_, index) => (
          <View
            key={index}
            style={[styles.tile, styles.tileMissing, { borderColor: colors.onAccent }]}>
            <Text style={[styles.question, { color: colors.onAccent }]}>?</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '800' },
  count: { fontSize: 13, fontWeight: '800' },
  text: { fontSize: 13, fontWeight: '600', marginTop: 4, opacity: 0.7 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 14 },
  tile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  tileMissing: { borderWidth: 1.5, borderStyle: 'dashed', opacity: 0.5 },
  question: { fontSize: 18, fontWeight: '800' },
});
