import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/use-color-scheme';

type Props = {
  name: string;
  subtitle: string;
  onSettings: () => void;
  onEditName?: () => void; // si fourni, toucher le nom permet de le modifier
};

// « Camille Martin » -> « CM »
function initials(name: string): string {
  const words = name.split(' ').filter((word) => word.length > 0);
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('');
}

export function ProfileHeader({ name, subtitle, onSettings, onEditName }: Props) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
        <Text style={[styles.initials, { color: colors.onPrimary }]}>{initials(name)}</Text>
      </View>
      <View style={styles.texts}>
        <Pressable
          onPress={onEditName}
          disabled={!onEditName}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Modifier le nom d'utilisateur"
          style={styles.nameRow}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {name}
          </Text>
          {onEditName && <Ionicons name="create-outline" size={18} color={colors.textSecondary} />}
        </Pressable>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>
      <Pressable
        onPress={onSettings}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Réglages"
        style={[styles.settings, { backgroundColor: colors.surface }]}>
        <Ionicons name="settings-outline" size={20} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontSize: 22, fontWeight: '800' },
  texts: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 24, fontWeight: '800', flexShrink: 1 },
  subtitle: { fontSize: 13, marginTop: 2 },
  settings: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});