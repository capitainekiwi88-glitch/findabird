import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/use-color-scheme';

type LinkProps = { label: string; value?: string; onPress: () => void };

// Ligne qui ouvre quelque chose : un libellé, une valeur éventuelle, un chevron.
export function SettingsLinkRow({ label, value, onPress }: LinkProps) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      {value !== undefined && (
        <Text style={[styles.value, { color: colors.textSecondary }]}>{value}</Text>
      )}
      <Ionicons name="chevron-forward" size={16} color={colors.tabIconDefault} />
    </Pressable>
  );
}

type SwitchProps = { label: string; value: boolean; onValueChange: (value: boolean) => void };

// Ligne avec un interrupteur. Toute la ligne est cliquable, c'est plus confortable au doigt.
export function SettingsSwitchRow({ label, value, onValueChange }: SwitchProps) {
  const colors = useColors();
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      aria-checked={value}
      style={styles.row}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.track,
          value
            ? { backgroundColor: colors.primary, alignItems: 'flex-end' }
            : { backgroundColor: colors.backgroundSelected, alignItems: 'flex-start' },
        ]}>
        <View style={styles.thumb} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 54, paddingHorizontal: 16 },
  label: { flex: 1, fontSize: 14, fontWeight: '700' },
  value: { fontSize: 12 },
  track: { width: 46, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center' },
  thumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' },
});
