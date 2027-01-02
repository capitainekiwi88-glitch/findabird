import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '@/hooks/use-color-scheme';
import { showDevNotification } from '@/lib/utils/dev-notification';
import { formatDateFR } from '@/lib/utils/format-date';

// En-tête de l'accueil : date, bonjour, et la cloche.
export function HomeHeader({ firstName }: { firstName: string }) {
  const colors = useColors();
  return (
    <View style={styles.header}>
      <View>
        <Text style={[styles.date, { color: colors.textSecondary }]}>{formatDateFR()}</Text>
        <Text style={[styles.greeting, { color: colors.text }]}>Bonjour {firstName}</Text>
      </View>
      <Pressable
        onPress={showDevNotification}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Notifications"
        style={[styles.bell, { backgroundColor: colors.surface }]}>
        <Ionicons name="notifications-outline" size={20} color={colors.text} />
        <View style={[styles.bellDot, { backgroundColor: colors.accent }]} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { fontSize: 12 },
  greeting: { fontSize: 26, fontWeight: '800' },
  bell: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4 },
});
