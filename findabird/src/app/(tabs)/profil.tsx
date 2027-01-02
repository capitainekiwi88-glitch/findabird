import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
import { getProfile, saveProfile } from '@/lib/data/user-data';

const VISIBLE_BADGES = 4;
const DEFAULT_NAME = 'Utilisateur';
const MAX_NAME_LENGTH = 30;
const TITLES = ['Observateur', 'Observatrice'];

export default function ProfilScreen() {
  const colors = useColors();
  const { name, subtitle, stats, challenge, badges, reload } = useProfileData();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftTitle, setDraftTitle] = useState(TITLES[0]);

  function openEditor() {
    setDraft(name);
    setDraftTitle(getProfile().titre_user);
    setEditing(true);
  }

  function saveName() {
    // Un nom vide revient au nom par défaut.
    const clean = draft.trim().slice(0, MAX_NAME_LENGTH) || DEFAULT_NAME;
    saveProfile({ ...getProfile(), nom_user: clean, titre_user: draftTitle });
    reload();
    setEditing(false);
  }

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
          onEditName={openEditor}
        />

        {/* Statistiques */}
        <StatsCard
          species={stats.species}
          observations={stats.observations}
          outings={stats.outings}
        />


        {/* Compte : sauvegarde du carnet */}
        <LinkRow
          icon="cloud-upload-outline"
          label="Mon compte (sauvegarde du carnet)"
          onPress={() => router.push('/compte')}
        />
      </ScrollView>

      {/* Modifier le nom d'utilisateur */}
      <Modal visible={editing} transparent animationType="fade" onRequestClose={() => setEditing(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditing(false)} />
          <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
            <Text style={[styles.dialogTitle, { color: colors.text }]}>Mon profil</Text>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Nom d'utilisateur</Text>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={DEFAULT_NAME}
              placeholderTextColor={colors.textSecondary}
              maxLength={MAX_NAME_LENGTH}
              autoFocus
              selectTextOnFocus
              returnKeyType="done"
              onSubmitEditing={saveName}
              style={[styles.input, { color: colors.text, backgroundColor: colors.background }]}
            />
            <Text style={[styles.label, { color: colors.textSecondary }]}>Je suis</Text>
            <View style={styles.titles}>
              {TITLES.map((title) => {
                const active = title === draftTitle;
                return (
                  <Pressable
                    key={title}
                    onPress={() => setDraftTitle(title)}
                    style={[
                      styles.titleChip,
                      { backgroundColor: active ? colors.primary : colors.background },
                    ]}>
                    <Text
                      style={[
                        styles.titleChipText,
                        { color: active ? colors.onPrimary : colors.text },
                      ]}>
                      {title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.actions}>
              <Pressable onPress={() => setEditing(false)} hitSlop={8} style={styles.action}>
                <Text style={[styles.actionText, { color: colors.textSecondary }]}>Annuler</Text>
              </Pressable>
              <Pressable
                onPress={saveName}
                hitSlop={8}
                style={[styles.action, styles.save, { backgroundColor: colors.primary }]}>
                <Text style={[styles.actionText, { color: colors.onPrimary }]}>Enregistrer</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
  section: { marginTop: 8 },
  badges: { flexDirection: 'row', gap: 8 },

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10,15,40,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: { borderRadius: 20, padding: 20, gap: 14 },
  dialogTitle: { fontSize: 18, fontWeight: '800' },
  input: { borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 16 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: -6 },
  titles: { flexDirection: 'row', gap: 10 },
  titleChip: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  titleChipText: { fontSize: 15, fontWeight: '700' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  action: { paddingHorizontal: 16, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  save: {},
  actionText: { fontSize: 15, fontWeight: '700' },
});