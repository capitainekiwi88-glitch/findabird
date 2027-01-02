import { StyleSheet, Text, View } from 'react-native';

import { BirdAvatar } from '@/components/ui/bird-avatar';
import { useColors } from '@/hooks/use-color-scheme';
import type { useCarnetData } from '@/hooks/use-carnet-data';

type Recent = ReturnType<typeof useCarnetData>['recent'];

// La liste « Vos dernières observations ».
export function RecentObservations({ recent }: { recent: Recent }) {
  const colors = useColors();
  return (
    <View style={[styles.listCard, { backgroundColor: colors.surface }]}>
      {recent.length === 0 && (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>
          Aucune observation pour l'instant. Identifiez votre premier oiseau !
        </Text>
      )}
      {recent.map((obs, index) => (
        <View key={obs.id}>
          {index > 0 && <View style={[styles.separator, { backgroundColor: colors.background }]} />}
          <View style={styles.row}>
            <View style={[styles.avatar, { backgroundColor: colors.background }]}>
              <BirdAvatar colors={obs.colors} size={40} />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowName, { color: colors.text }]}>{obs.name}</Text>
              <Text style={[styles.rowMeta, { color: colors.textSecondary }]}>{obs.when}</Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  listCard: { borderRadius: 20, overflow: 'hidden' },
  separator: { height: 1, marginHorizontal: 12 },
  empty: { padding: 16, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  avatar: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '700' },
  rowMeta: { fontSize: 12, marginTop: 2 },
});
