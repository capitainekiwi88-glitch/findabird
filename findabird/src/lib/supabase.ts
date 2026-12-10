import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Tant que le fichier .env.local n'est pas rempli, « supabase » vaut null
// et l'appli reste 100 % locale.
export const supabase =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: localStorage, // la session est gardée sur le téléphone
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

// Conseil de la documentation : ne renouveler la session que lorsque l'appli est à l'écran.
AppState.addEventListener('change', (state) => {
  if (!supabase) return;
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

// Donne l'identifiant de l'utilisateur dans Supabase, ou null si on ne peut pas se connecter.
// Pour l'instant le compte est anonyme : il est créé tout seul à la première synchronisation,
// sans e-mail ni mot de passe.
// Le jour où l'appli a un écran de connexion, c'est la seule fonction à changer.
export async function getUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: created, error } = await supabase.auth.signInAnonymously();
  if (error || !created.user) return null;
  return created.user.id;
}
