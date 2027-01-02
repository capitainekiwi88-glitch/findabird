import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FILTERS, type Filter } from '@/constants/carte';
import { useColors } from '@/hooks/use-color-scheme';

type Props = { query: string; onQuery: (t: string) => void; filter: Filter; onFilter: (f: Filter) => void };

// Barre du haut : recherche + filtres qui défilent de gauche à droite.
export function FilterBar({ query, onQuery, filter, onFilter }: Props) {
  const colors = useColors();
  return (
    <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
      <View style={[styles.search, { backgroundColor: colors.surface }]}>
        <Ionicons name="search" size={20} color={colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={onQuery}
          placeholder="Rechercher une espèce"
          placeholderTextColor={colors.textSecondary}
          style={[styles.searchInput, { color: colors.text }]}
        />
        {query.length > 0 ? (
          <Pressable onPress={() => onQuery('')} hitSlop={10}>
            <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
          </Pressable>
        ) : (
          <Ionicons name="filter-outline" size={22} color={colors.text} />
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}
        contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable key={f.key} onPress={() => onFilter(f.key)}
              style={[styles.chip, { backgroundColor: active ? colors.text : colors.surface }]}>
              <Text style={[styles.chipText, { color: active ? colors.background : colors.text }]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 18, paddingHorizontal: 16,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },
  searchInput: { flex: 1, fontSize: 15 },
  chipsScroll: { marginHorizontal: -20 }, // la barre va jusqu'au bord de l'écran
  chips: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, elevation: 3 },
  chipText: { fontSize: 13, fontWeight: '700' },
});
