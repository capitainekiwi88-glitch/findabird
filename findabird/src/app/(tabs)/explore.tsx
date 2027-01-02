import { useState } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CarnetCard } from '@/components/carnet/carnet-card';
import { CarnetHeader } from '@/components/carnet/carnet-header';
import { SpeciesSheet } from '@/components/carnet/species-sheet';
import { COLS, GAP } from '@/constants/carnet';
import { BottomTabInset } from '@/constants/theme';
import { useCarnetList } from '@/hooks/carnet/use-carnet-list';
import { useColors } from '@/hooks/use-color-scheme';
import { useCarnetData, type CarnetSpecies } from '@/hooks/use-carnet-data';

// Page Carnet
export default function CarnetScreen() {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const { species, seenCount, since } = useCarnetData();
  const list = useCarnetList(species);
  const [selected, setSelected] = useState<CarnetSpecies | null>(null);

  const cardW = Math.floor((width - 40 - GAP * (COLS - 1)) / COLS);

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <FlatList
        data={list.data}
        keyExtractor={(s) => s.id}
        numColumns={COLS}
        ListHeaderComponent={
          <CarnetHeader
            seenCount={seenCount}
            since={since}
            query={list.query}
            onQuery={list.changeQuery}
            filter={list.filter}
            onFilter={list.changeFilter}
          />
        }
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={[styles.content, { paddingBottom: BottomTabInset + 24 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onEndReachedThreshold={0.5}
        onEndReached={list.loadMore}
        initialNumToRender={9}
        maxToRenderPerBatch={9}
        windowSize={5}
        removeClippedSubviews
        ListEmptyComponent={
          <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 24 }}>
            {list.query ? 'Aucun oiseau ne correspond à la recherche.' : 'Aucune espèce dans cette catégorie.'}
          </Text>
        }
        renderItem={({ item }) => <CarnetCard item={item} width={cardW} onPress={() => setSelected(item)} />}
      />

      <SpeciesSheet selected={selected} onClose={() => setSelected(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, gap: GAP },
});
