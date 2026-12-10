import { Children, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/use-color-scheme';

type Props = { title: string; children: ReactNode };

// Un titre, puis une carte blanche qui contient les lignes.
// Un trait fin est glissé entre deux lignes.
export function SettingsSection({ title, children }: Props) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: colors.textSecondary }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {Children.toArray(children).map((row, index) => (
          <View key={index}>
            {index > 0 && (
              <View style={[styles.separator, { backgroundColor: colors.background }]} />
            )}
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10, marginTop: 8 },
  title: { fontSize: 14, fontWeight: '700' },
  card: { borderRadius: 20, overflow: 'hidden' },
  separator: { height: 1, marginLeft: 16 },
});
