import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import {
  createAccount,
  getAccountInfo,
  signInToAccount,
  signOutOfAccount,
  type AccountInfo,
} from '@/lib/data/account';

export type Mode = 'create' | 'login';

// Toute la logique de la page « Mon compte » : état du formulaire, création, connexion, déconnexion.
export function useAccountForm() {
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
  const showForm = !!info && (!info.permanent || switching);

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

  return {
    info, mode, switching, email, password, showPassword, busy, error,
    hasAccount, currentMode, showForm,
    setEmail, setPassword,
    toggleShowPassword: () => setShowPassword((v) => !v),
    chooseMode: (m: Mode) => { setMode(m); setError(null); },
    startSwitching: () => { setSwitching(true); setError(null); },
    cancelSwitching: () => { setSwitching(false); setError(null); },
    submit, confirmSignOut,
  };
}

export type AccountForm = ReturnType<typeof useAccountForm>;
