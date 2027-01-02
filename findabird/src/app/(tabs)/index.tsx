import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HeroCard } from '@/components/home/hero-card';
import { SectionHeader } from '@/components/home/section-header';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import { useCarnetData } from '@/hooks/use-carnet-data';

import { BirdAvatar } from '@/components/bird-avatar';


const GITHUB_URL = 'https://github.com/capitainekiwi88-glitch/findabird';

function showDevNotification() {
  Alert.alert(
    'Find AI Bird est en développement',
    "Suivez l'avancement du projet et le code source sur GitHub.",
    [
      { text: 'Plus tard', style: 'cancel' },
      {
        text: 'Ouvrir GitHub',
        onPress: () =>
          Linking.openURL(GITHUB_URL).catch(() =>
            Alert.alert('Impossible d\'ouvrir le lien', GITHUB_URL),
          ),
      },
    ],
  );
}

const formatDateFR = (date: Date = new Date()) => {
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

export default function HomeScreen() {
  const colors = useColors();
  const { firstName, recent } = useCarnetData();

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: BottomTabInset + Spacing.four }]}
        showsVerticalScrollIndicator={false}>

        {/* En-tête */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.date, { color: colors.textSecondary }]}>
            {formatDateFR()}
          </Text>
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

        {/* Hero */}
        <HeroCard
          onPhoto={() => router.push('/identifier')}
        />

        
        {/* Dernières observations */}
        <View style={styles.section}>
          <SectionHeader title="Vos dernières observations" />
        </View>
        <View style={[styles.listCard, { backgroundColor: colors.surface }]}>
          {recent.length === 0 && (
            <Text style={[styles.empty, { color: colors.textSecondary }]}>
              Aucune observation pour l'instant. Identifiez votre premier oiseau !
            </Text>
          )}
          {recent.map((obs, index) => (
            <View key={obs.id}>
              {index > 0 && <View style={[styles.separator, { backgroundColor: colors.background }]} />}
              <View style={styles.row}>
                <View style={[styles.avatar, { backgroundColor: colors.background }]}>
                  <BirdAvatar colors={obs.colors} size={40} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowName, { color: colors.text }]}>{obs.name}</Text>
                  <Text style={[styles.rowMeta, { color: colors.textSecondary }]}>{obs.when}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { fontSize: 12 },
  greeting: { fontSize: 26, fontWeight: '800' },
  bell: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4 },
  section: { marginTop: 8 },

  carouselBleed: { marginHorizontal: -20 }, // debordement du logo au milieu 
  carousel: { paddingHorizontal: 20, gap: 10 },
  listCard: { borderRadius: 20, overflow: 'hidden' },
  separator: { height: 1, marginHorizontal: 12 },
  empty: { padding: 16, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  avatar: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '700' },
  rowMeta: { fontSize: 12, marginTop: 2 },
});