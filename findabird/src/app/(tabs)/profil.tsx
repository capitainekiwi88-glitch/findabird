import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EditProfileDialog } from '@/components/profil/edit-profile-dialog';
import { LinkRow } from '@/components/profil/link-row';
import { ProfileHeader } from '@/components/profil/profile-header';
import { StatsCard } from '@/components/profil/stats-card';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import { useProfileData } from '@/hooks/use-profile-data';

// Page Profil 
export default function ProfilScreen() {
  const colors = useColors();
  const { name, subtitle, stats, reload } = useProfileData();
  const [editing, setEditing] = useState(false);

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: BottomTabInset + Spacing.four }]}
        showsVerticalScrollIndicator={false}>
        <ProfileHeader
          name={name}
          subtitle={subtitle}
          onSettings={() => router.push('/reglages')}
          onEditName={() => setEditing(true)}
        />
        <StatsCard species={stats.species} observations={stats.observations} outings={stats.outings} />
        <LinkRow
          icon="cloud-upload-outline"
          label="Mon compte (sauvegarde du carnet)"
          onPress={() => router.push('/compte')}
        />
      </ScrollView>

      <EditProfileDialog visible={editing} name={name} onClose={() => setEditing(false)} onSaved={reload} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
});
