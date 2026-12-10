import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useColors } from '@/hooks/use-color-scheme';

type Props = { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void };

export function LinkRow({ icon, label, onPress }: Props) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} style={[styles.row, { backgroundColor: colors.surface }]}>
      <Ionicons name={icon} size={20} color={colors.text} />
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.tabIconDefault} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 16 },
  label: { flex: 1, fontSize: 14, fontWeight: '700' },
});
