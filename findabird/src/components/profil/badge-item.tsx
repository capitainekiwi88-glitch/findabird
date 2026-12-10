import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/use-color-scheme';

type IconName = keyof typeof Ionicons.glyphMap;

type Props = { name: string; icon: string; unlocked: boolean };

export function BadgeItem({ name, icon, unlocked }: Props) {
  const colors = useColors();
  const tint = unlocked ? colors.primary : colors.tabIconDefault;
  const fill = unlocked ? colors.backgroundElement : 'transparent';
  // Le nom de l'icône vient des données : s'il est inconnu, on affiche un ruban plutôt que rien.
  const iconName = icon in Ionicons.glyphMap ? (icon as IconName) : 'ribbon-outline';
  return (
    <View style={styles.item}>
      <View style={[styles.circle, { borderColor: tint, backgroundColor: fill }]}>
        <Ionicons name={iconName} size={24} color={tint} />
      </View>
      <Text
        style={[styles.name, { color: unlocked ? colors.text : colors.tabIconDefault }]}
        numberOfLines={2}>
        {name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flex: 1, alignItems: 'center', gap: 8 },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
});
