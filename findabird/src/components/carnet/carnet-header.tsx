import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { FILTERS, type Filter } from '@/constants/carnet';
import { useColors } from '@/hooks/use-color-scheme';

type Props = {
  seenCount: number;
  since: string | null;
  query: string;
  onQuery: (t: string) => void;
  filter: Filter;
  onFilter: (f: Filter) => void;
};

// En-tête du carnet : titre, compteur, recherche et filtres.
export function CarnetHeader({ seenCount, since, query, onQuery, filter, onFilter }: Props) {
  const colors = useColors();
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: colors.text }]}>Mon carnet</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {since
          ? `${seenCount} espèce${seenCount > 1 ? 's' : ''} depuis le ${since}`
          : "Aucune espèce observée pour l'instant"}
      </Text>

      <View style={[styles.searchBox, { backgroundColor: colors.surface }]}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={onQuery}
          placeholder="Rechercher un oiseau"
          placeholderTextColor={colors.textSecondary}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={[styles.searchInput, { color: colors.text }]}
        />
        {query.length > 0 && (
          <Pressable onPress={() => onQuery('')} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      <View style={styles.chips}>
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => onFilter(f.key)}
              style={[styles.chip, { backgroundColor: active ? colors.text : colors.surface }]}
            >
              <Text style={[styles.chipText, { color: active ? colors.background : colors.text }]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14, paddingTop: 8, paddingBottom: 6 },
  title: { fontSize: 32, fontWeight: '800' },
  subtitle: { fontSize: 14, marginTop: -8 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 0 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 },
  chipText: { fontSize: 13, fontWeight: '700' },
});
