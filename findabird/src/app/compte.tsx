import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccountForm } from '@/components/compte/account-form';
import { ConnectedCard } from '@/components/compte/connected-card';
import { Spacing } from '@/constants/theme';
import { useAccountForm } from '@/hooks/compte/use-account-form';
import { useColors } from '@/hooks/use-color-scheme';

// Page « Mon compte » : elle choisit entre la carte « connecté » et le formulaire.
export default function AccountScreen() {
  const colors = useColors();
  const account = useAccountForm();
  const { info } = account;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityLabel="Retour"
            style={[styles.back, { backgroundColor: colors.surface }]}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>Mon compte</Text>
        </View>

        {info === null && (
          <Text style={[styles.text, { color: colors.textSecondary }]}>
            La sauvegarde en ligne n'est pas configurée sur cette version de l'appli.
          </Text>
        )}

        {info && info.permanent && !account.switching && (
          <ConnectedCard email={info.email} onSwitch={account.startSwitching} onSignOut={account.confirmSignOut} />
        )}

        {account.showForm && <AccountForm account={account} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: Spacing.four, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800' },
  text: { fontSize: 14, lineHeight: 20 },
});
