import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '@/hooks/use-color-scheme';

type Props = { email?: string; onSwitch: () => void; onSignOut: () => void };

// Carte affichée quand on est déjà connecté à un compte enregistré.
export function ConnectedCard({ email, onSwitch, onSignOut }: Props) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Ionicons name="checkmark-circle" size={28} color={colors.primary} />
      <Text style={[styles.cardTitle, { color: colors.text }]}>Carnet sauvegardé</Text>
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        Connecté avec {email}. Sur un autre téléphone, ou après une réinstallation, connectez-vous avec cette adresse
        pour retrouver votre carnet.
      </Text>
      <Pressable onPress={onSwitch} style={[styles.button, { backgroundColor: colors.primary }]}>
        <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Se connecter à un nouveau compte</Text>
      </Pressable>
      <Pressable onPress={onSignOut} style={[styles.button, { backgroundColor: colors.background }]}>
        <Text style={[styles.buttonText, { color: colors.text }]}>Se déconnecter</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 18, gap: 10 },
  cardTitle: { fontSize: 18, fontWeight: '800' },
  text: { fontSize: 14, lineHeight: 20 },
  button: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 15, fontWeight: '700' },
});
