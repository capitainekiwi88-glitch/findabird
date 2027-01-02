import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColors } from '@/hooks/use-color-scheme';
import type { AccountForm as AccountFormState, Mode } from '@/hooks/compte/use-account-form';

// Formulaire : créer un compte ou se connecter (e-mail + mot de passe avec un œil).
export function AccountForm({ account }: { account: AccountFormState }) {
  const colors = useColors();
  const { hasAccount, currentMode, mode, info } = account;

  return (
    <>
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        {hasAccount
          ? `Vous êtes connecté avec ${info?.email}. Entrez les identifiants du compte auquel vous voulez vous connecter.`
          : "Sans compte, vos données sont perdues si vous réinstallez l'appli ou changez de téléphone. Créez un compte pour les garder."}
      </Text>

      {/* Créer un compte n'est proposé qu'à quelqu'un qui n'en a pas encore */}
      {!hasAccount && (
        <View style={styles.modes}>
          {(['create', 'login'] as Mode[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => account.chooseMode(m)}
              style={[styles.mode, { backgroundColor: mode === m ? colors.primary : colors.surface }]}>
              <Text style={[styles.modeText, { color: mode === m ? colors.onPrimary : colors.text }]}>
                {m === 'create' ? 'Créer un compte' : "J'ai déjà un compte"}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <TextInput
        value={account.email}
        onChangeText={account.setEmail}
        placeholder="Adresse e-mail"
        placeholderTextColor={colors.textSecondary}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        style={[styles.input, { color: colors.text, backgroundColor: colors.surface }]}
      />

      <View style={[styles.passwordRow, { backgroundColor: colors.surface }]}>
        <TextInput
          value={account.password}
          onChangeText={account.setPassword}
          placeholder="Mot de passe (6 caractères minimum)"
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={!account.showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.passwordInput, { color: colors.text }]}
        />
        <Pressable
          onPress={account.toggleShowPassword}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={account.showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
          <Ionicons name={account.showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      {currentMode === 'login' && !hasAccount && (
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          Les données de ce compte remplaceront celles de ce téléphone.
        </Text>
      )}
      {account.error && <Text style={styles.error}>{account.error}</Text>}

      <Pressable
        onPress={account.submit}
        disabled={account.busy}
        style={[styles.button, { backgroundColor: colors.primary, opacity: account.busy ? 0.6 : 1 }]}>
        <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
          {account.busy ? 'Un instant…' : currentMode === 'create' ? 'Créer mon compte' : 'Me connecter'}
        </Text>
      </Pressable>

      {hasAccount && (
        <Pressable onPress={account.cancelSwitching} style={styles.cancel}>
          <Text style={[styles.buttonText, { color: colors.textSecondary }]}>Annuler</Text>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 14, lineHeight: 20 },
  note: { fontSize: 12 },
  error: { color: '#C0392B', fontSize: 13 },
  modes: { flexDirection: 'row', gap: 10 },
  mode: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  modeText: { fontSize: 14, fontWeight: '700' },
  input: { height: 48, borderRadius: 12, paddingHorizontal: 14, fontSize: 16 },
  passwordRow: { height: 48, borderRadius: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  passwordInput: { flex: 1, fontSize: 16, paddingVertical: 0 },
  button: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 15, fontWeight: '700' },
  cancel: { height: 40, alignItems: 'center', justifyContent: 'center' },
});
