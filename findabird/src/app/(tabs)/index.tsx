import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HeroCard } from '@/components/home/hero-card';
import { HomeHeader } from '@/components/home/home-header';
import { RecentObservations } from '@/components/home/recent-observations';
import { SectionHeader } from '@/components/home/section-header';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import { useCarnetData } from '@/hooks/use-carnet-data';

// Page d'accueil : en-tête, bouton photo, dernières observations.
export default function HomeScreen() {
  const colors = useColors();
  const { firstName, recent } = useCarnetData();

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: BottomTabInset + Spacing.four }]}
        showsVerticalScrollIndicator={false}>
        <HomeHeader firstName={firstName} />
        <HeroCard onPhoto={() => router.push('/identifier')} />
        <View style={styles.section}>
          <SectionHeader title="Vos dernières observations" />
        </View>
        <RecentObservations recent={recent} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  section: { marginTop: 8 },
});
