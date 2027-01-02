import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BirdAvatar } from '@/components/ui/bird-avatar';
import { useColors } from '@/hooks/use-color-scheme';
import type { CarnetSpecies } from '@/hooks/use-carnet-data';

// Une carte de la grille : l'oiseau coloré s'il a été vu, sinon un point d'interrogation.
export function CarnetCard({ item, width, onPress }: { item: CarnetSpecies; width: number; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width },
        item.discovered
          ? { backgroundColor: colors.surface, borderColor: 'transparent' }
          : { backgroundColor: 'rgba(120,130,160,0.08)', borderColor: 'rgba(120,130,160,0.35)', borderStyle: 'dashed' },
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={[styles.tile, { backgroundColor: item.discovered ? colors.background : 'transparent' }]}>
        {/* Une espèce pas encore vue : une simple icône (un SVG par espèce serait trop lourd). */}
        {item.discovered ? (
          <BirdAvatar colors={item.colors} size={Math.floor(width * 0.8)} />
        ) : (
          <Ionicons name="help" size={Math.floor(width * 0.4)} color="#C5CBDA" />
        )}
      </View>
      <Text
        numberOfLines={1}
        style={[styles.name, { color: item.discovered ? colors.text : '#9AA1B5', fontSize: item.discovered ? 13 : 12 }]}
      >
        {item.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 10, borderWidth: 1.5 },
  tile: { width: '100%', aspectRatio: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '800', marginTop: 8 },
});
