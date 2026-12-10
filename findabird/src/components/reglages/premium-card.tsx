import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/use-color-scheme';

type Props = { onTry: () => void };

export function PremiumCard({ onTry }: Props) {
  const colors = useColors();
  // Carte « inversée » : le fond prend la couleur du texte, et le texte celle du fond.
  return (
    <View style={[styles.card, { backgroundColor: colors.text }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.background }]}>Passer à Premium</Text>
        <Ionicons name="leaf-outline" size={24} color={colors.accent} />
      </View>
      <Text style={[styles.text, { color: colors.background }]}>
        Identification hors-ligne partout, toutes les régions, statistiques détaillées.
      </Text>
      <Pressable style={[styles.button, { backgroundColor: colors.accent }]} onPress={onTry}>
        <Text style={[styles.buttonText, { color: colors.onAccent }]}>Essayer 7 jours</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 16, gap: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  text: { fontSize: 13, lineHeight: 18, maxWidth: '75%' },
  button: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: { fontSize: 14, fontWeight: '700' },
});
