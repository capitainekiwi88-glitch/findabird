import { Animated, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomTabInset } from '@/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import type { BottomSheetState } from '@/hooks/carte/use-bottom-sheet';
import type { Row } from '@/hooks/carte/use-map-view';
import { formatDistance } from '@/lib/utils/geo';

type Props = {
  sheet: BottomSheetState;
  title: string;
  linkLabel: string;
  onLink: () => void;
  rows: Row[];
  selectedSpecies?: string | null;
  onSelectRow: (row: Row) => void;
};

// Panneau du bas : la liste des oiseaux (à proximité, ou à l'endroit touché).
export function PlacesSheet({ sheet, title, linkLabel, onLink, rows, selectedSpecies, onSelectRow }: Props) {
  const colors = useColors();
  return (
    <Animated.View style={[styles.sheet, { height: sheet.FULL, backgroundColor: colors.surface, transform: [{ translateY: sheet.y }] }]}>
      <View {...sheet.panHandlers} style={styles.dragZone}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Pressable onPress={onLink} hitSlop={10}>
            <Text style={styles.link}>{linkLabel}</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        scrollEnabled={sheet.fullOpen}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: BottomTabInset + 24 }}
        ListEmptyComponent={<Text style={{ color: colors.textSecondary, paddingVertical: 12 }}>Aucune observation.</Text>}
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() => onSelectRow(item)}
            style={[
              styles.row,
              index > 0 && { borderTopWidth: 1, borderTopColor: colors.background },
              item.species === selectedSpecies && { backgroundColor: colors.background },
            ]}>
            <View style={[styles.thumb, { backgroundColor: colors.background }]}>
              <Text style={{ fontSize: 24 }}>{item.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowName, { color: colors.text }]}>{item.species}</Text>
              <Text style={[styles.rowMeta, { color: colors.textSecondary }]}>{item.meta}</Text>
            </View>
            <Text style={[styles.rowDistance, { color: colors.textSecondary }]}>{formatDistance(item.distance)}</Text>
          </Pressable>
        )}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    elevation: 12, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10,
  },
  dragZone: { paddingTop: 10, paddingHorizontal: 20, paddingBottom: 6 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#C9CCD4', marginBottom: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 19, fontWeight: '800' },
  link: { color: '#4455CC', fontWeight: '700', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderRadius: 14 },
  thumb: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowName: { fontSize: 16, fontWeight: '800' },
  rowMeta: { fontSize: 13, marginTop: 2 },
  rowDistance: { fontSize: 14, fontWeight: '600' },
});
