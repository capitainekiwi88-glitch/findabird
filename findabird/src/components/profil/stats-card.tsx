import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/use-color-scheme';

type Props = { species: number; observations: number; outings: number };

// « espèce » pour 0 ou 1, « espèces » à partir de 2
function plural(count: number, word: string): string {
  return count > 1 ? word + 's' : word;
}

export function StatsCard({ species, observations, outings }: Props) {
  const colors = useColors();
  const items = [
    { value: species, label: plural(species, 'espèce') },
    { value: observations, label: plural(observations, 'observation') },
    { value: outings, label: plural(outings, 'sortie') },
  ];
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {items.map((item) => (
        <View key={item.label} style={styles.item}>
          <Text style={[styles.value, { color: colors.text }]}>{item.value}</Text>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', borderRadius: 20, padding: 16 },
  item: { flex: 1 },
  value: { fontSize: 24, fontWeight: '800' },
  label: { fontSize: 13, marginTop: 2 },
});
