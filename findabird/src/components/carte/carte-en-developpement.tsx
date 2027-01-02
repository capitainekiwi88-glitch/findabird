import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useColors } from '@/hooks/use-color-scheme';

// Affiché à la place de la carte quand CARTE_DISPONIBLE est à false.
export function CarteEnDeveloppement() {
  const colors = useColors();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <Ionicons name="map-outline" size={56} color={colors.primary} />
      <Text style={[styles.title, { color: colors.text }]}>Carte</Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>Cette page est en développement.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  title: { fontSize: 24, fontWeight: '800' },
  message: { fontSize: 16, textAlign: 'center' },
});
