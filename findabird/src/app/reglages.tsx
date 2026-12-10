import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PremiumCard } from '@/components/reglages/premium-card';
import { SettingsLinkRow, SettingsSwitchRow } from '@/components/reglages/settings-row';
import { SettingsSection } from '@/components/reglages/settings-section';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import { useSettings } from '@/hooks/use-settings';
import { comingSoon } from '@/lib/coming-soon';
import { deleteUserData } from '@/lib/data/user-data';
import { EXPORT_STRATEGIES, exportNotebook } from '@/lib/export/export-notebook';

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/profil');
  }
}

export default function ReglagesScreen() {
  const colors = useColors();
  const { settings, update } = useSettings();
  const exportStrategy = EXPORT_STRATEGIES[settings.format_export_reglage] ?? EXPORT_STRATEGIES.csv;

  function chooseExport() {
    // Un bouton par format disponible. Le format choisi devient celui affiché sur la ligne.
    const buttons = Object.entries(EXPORT_STRATEGIES).map(([format, strategy]) => ({
      text: strategy.label,
      onPress: () => {
        update({ format_export_reglage: format });
        exportNotebook(strategy).catch(() => {
          Alert.alert('Export impossible', "Le fichier n'a pas pu être créé.");
        });
      },
    }));
    Alert.alert('Exporter mon carnet', 'Dans quel format ?', [
      { text: 'Annuler', style: 'cancel' },
      ...buttons,
    ]);
  }

  function confirmDelete() {
    Alert.alert(
      'Supprimer mes données',
      'Votre profil, vos réglages et vos observations seront effacés du téléphone ' +
        'et de la base. Cette action est définitive.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            deleteUserData();
            goBack();
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* En-tête */}
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Retour"
            style={[styles.back, { backgroundColor: colors.surface }]}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>Réglages</Text>
        </View>

        <PremiumCard onTry={comingSoon} />

        <SettingsSection title="Identification">
          <SettingsLinkRow
            label="Région d'observation"
            value={settings.region_reglage}
            onPress={comingSoon}
          />
          <SettingsLinkRow label="Packs hors-ligne" value="1 installé" onPress={comingSoon} />
          <SettingsSwitchRow
            label="Ajuster selon la saison"
            value={settings.saison_reglage}
            onValueChange={(value) => update({ saison_reglage: value })}
          />
        </SettingsSection>

        <SettingsSection title="Notifications">
          <SettingsSwitchRow
            label="Espèce rare à proximité"
            value={settings.notif_rare_reglage}
            onValueChange={(value) => update({ notif_rare_reglage: value })}
          />
          <SettingsSwitchRow
            label="Retour des migrateurs"
            value={settings.notif_migrateurs_reglage}
            onValueChange={(value) => update({ notif_migrateurs_reglage: value })}
          />
          <SettingsSwitchRow
            label="Rappel de sortie"
            value={settings.notif_sortie_reglage}
            onValueChange={(value) => update({ notif_sortie_reglage: value })}
          />
        </SettingsSection>

        <SettingsSection title="Données et confidentialité">
          <SettingsSwitchRow
            label="Partager mes observations"
            value={settings.partage_reglage}
            onValueChange={(value) => update({ partage_reglage: value })}
          />
          <SettingsSwitchRow
            label="Flouter mes positions"
            value={settings.floutage_reglage}
            onValueChange={(value) => update({ floutage_reglage: value })}
          />
          <SettingsLinkRow
            label="Exporter mon carnet"
            value={exportStrategy.label}
            onPress={chooseExport}
          />
          <SettingsLinkRow label="Supprimer mes données" onPress={confirmDelete} />
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: Spacing.four, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800' },
});
