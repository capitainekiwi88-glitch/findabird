import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SectionHeader } from '@/components/home/section-header';
import { BadgeItem } from '@/components/profil/badge-item';
import { ChallengeCard } from '@/components/profil/challenge-card';
import { LinkRow } from '@/components/profil/link-row';
import { ProfileHeader } from '@/components/profil/profile-header';
import { StatsCard } from '@/components/profil/stats-card';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import { useProfileData } from '@/hooks/use-profile-data';
import { comingSoon } from '@/lib/coming-soon';

const VISIBLE_BADGES = 4;

export default function ProfilScreen() {
  const colors = useColors();
  const { name, subtitle, stats, challenge, badges } = useProfileData();

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: BottomTabInset + Spacing.four }]}
        showsVerticalScrollIndicator={false}>

        {/* En-tête */}
        <ProfileHeader
          name={name}
          subtitle={subtitle}
          onSettings={() => router.push('/reglages')}
        />

        {/* Statistiques */}
        <StatsCard
          species={stats.species}
          observations={stats.observations}
          outings={stats.outings}
        />

        {/* Défi de la semaine */}
        {challenge && (
          <ChallengeCard text={challenge.text} birds={challenge.birds} goal={challenge.goal} />
        )}

        {/* Badges */}
        <View style={styles.section}>
          <SectionHeader
            title="Badges"
            seeAllLabel={`Les ${badges.length} badges`}
            onSeeAll={comingSoon}
          />
        </View>
        <View style={styles.badges}>
          {badges.slice(0, VISIBLE_BADGES).map((badge) => (
            <BadgeItem
              key={badge.id}
              name={badge.name}
              icon={badge.icon}
              unlocked={badge.unlocked}
            />
          ))}
        </View>

        {/* Bilan de l'année */}
        <LinkRow icon="stats-chart" label="Mon année en oiseaux" onPress={comingSoon} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
  section: { marginTop: 8 },
  badges: { flexDirection: 'row', gap: 8 },
});
