import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import {
  createAccount,
  getAccountInfo,
  signInToAccount,
  signOutOfAccount,
  type AccountInfo,
} from '@/lib/account';

type Mode = 'create' | 'login';

export default function AccountScreen() {
  const colors = useColors();
  const [info, setInfo] = useState<AccountInfo | null | undefined>(undefined); // undefined = chargement
  const [mode, setMode] = useState<Mode>('create');
  const [switching, setSwitching] = useState(false); // déjà connecté, et veut changer de compte
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAccountInfo().then(setInfo);
  }, []);

  const hasAccount = !!info?.permanent;
  // Avec un compte déjà enregistré, on ne peut pas en créer un autre : seulement se connecter à un autre.
  const currentMode: Mode = hasAccount ? 'login' : mode;

  async function run() {
    setBusy(true);
    setError(null);
    const message =
      currentMode === 'create'
        ? await createAccount(email, password)
        : await signInToAccount(email, password, hasAccount);
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    const wasCreation = currentMode === 'create';
    setInfo(await getAccountInfo());
    setSwitching(false);
    setEmail('');
    setPassword('');
    setShowPassword(false);
    Alert.alert(
      wasCreation ? 'Compte créé' : 'Connecté',
      wasCreation
        ? 'Votre carnet est sauvegardé. Vous le retrouverez en vous connectant avec cette adresse.'
        : 'Les données de votre compte ont été récupérées.',
    );
  }

  function submit() {
    if (!email.includes('@') || password.length < 6) {
      setError("Entrez une adresse e-mail et un mot de passe d'au moins 6 caractères.");
      return;
    }
    if (currentMode === 'create') {
      void run();
      return;
    }
    // Se connecter à un autre compte remplace ce qu'il y a sur le téléphone : on prévient d'abord.
    Alert.alert(
      'Remplacer les données de ce téléphone ?',
      hasAccount
        ? `Les données de ${info?.email} restent sauvegardées dans ce compte, mais seront retirées de ce téléphone ` +
            'et remplacées par celles du nouveau compte.'
        : 'Votre profil, vos réglages et vos observations actuels seront perdus et remplacés par ceux du compte. ' +
            "Si ce compte n'a encore aucune donnée, rien n'est remplacé.",
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Me connecter', style: 'destructive', onPress: () => void run() },
      ],
    );
  }

  function confirmSignOut() {
    Alert.alert(
      'Se déconnecter',
      'Vos données restent sauvegardées dans votre compte, mais elles seront retirées de ce téléphone.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Se déconnecter',
          style: 'destructive',
          onPress: async () => {
            await signOutOfAccount();
            setInfo(await getAccountInfo());
            setSwitching(false);
          },
        },
      ],
    );
  }

  const showForm = !!info && (!info.permanent || switching);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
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

        {/* Déjà connecté à un compte enregistré */}
        {info && info.permanent && !switching && (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Ionicons name="checkmark-circle" size={28} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>Carnet sauvegardé</Text>
            <Text style={[styles.text, { color: colors.textSecondary }]}>
              Connecté avec {info.email}. Sur un autre téléphone, ou après une réinstallation, connectez-vous avec
              cette adresse pour retrouver votre carnet.
            </Text>
            <Pressable
              onPress={() => {
                setSwitching(true);
                setError(null);
              }}
              style={[styles.button, { backgroundColor: colors.primary }]}>
              <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Se connecter à un nouveau compte</Text>
            </Pressable>
            <Pressable onPress={confirmSignOut} style={[styles.button, { backgroundColor: colors.background }]}>
              <Text style={[styles.buttonText, { color: colors.text }]}>Se déconnecter</Text>
            </Pressable>
          </View>
        )}

        {showForm && (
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
                    onPress={() => {
                      setMode(m);
                      setError(null);
                    }}
                    style={[styles.mode, { backgroundColor: mode === m ? colors.primary : colors.surface }]}>
                    <Text style={[styles.modeText, { color: mode === m ? colors.onPrimary : colors.text }]}>
                      {m === 'create' ? 'Créer un compte' : "J'ai déjà un compte"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Adresse e-mail"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surface }]}
            />

            {/* Mot de passe, avec un œil pour l'afficher en clair */}
            <View style={[styles.passwordRow, { backgroundColor: colors.surface }]}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Mot de passe (6 caractères minimum)"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.passwordInput, { color: colors.text }]}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={22}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>

            {currentMode === 'login' && !hasAccount && (
              <Text style={[styles.note, { color: colors.textSecondary }]}>
                Les données de ce compte remplaceront celles de ce téléphone.
              </Text>
            )}
            {error && <Text style={styles.error}>{error}</Text>}

            <Pressable
              onPress={submit}
              disabled={busy}
              style={[styles.button, { backgroundColor: colors.primary, opacity: busy ? 0.6 : 1 }]}>
              <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
                {busy ? 'Un instant…' : currentMode === 'create' ? 'Créer mon compte' : 'Me connecter'}
              </Text>
            </Pressable>

            {hasAccount && (
              <Pressable
                onPress={() => {
                  setSwitching(false);
                  setError(null);
                }}
                style={styles.cancel}>
                <Text style={[styles.buttonText, { color: colors.textSecondary }]}>Annuler</Text>
              </Pressable>
            )}
          </>
        )}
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
  note: { fontSize: 12 },
  error: { color: '#C0392B', fontSize: 13 },
  card: { borderRadius: 20, padding: 18, gap: 10 },
  cardTitle: { fontSize: 18, fontWeight: '800' },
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