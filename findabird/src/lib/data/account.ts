import { removeLocal, writeLocal } from '@/lib/data/local-store';
import { getUserId, supabase } from '@/lib/data/supabase';
import { clearQueue } from '@/lib/sync/sync-queue';
import { syncNow } from '@/lib/sync/sync-service';

// Le compte de l'utilisateur. Au départ c'est un compte anonyme (créé tout seul, lié à l'installation).
// Ici on le transforme en vrai compte (e-mail + mot de passe), pour retrouver ses données
// après une réinstallation ou sur un autre téléphone.

export type AccountInfo = { email: string | null; permanent: boolean };

function readable(message: string): string {
  const text = message.toLowerCase();
  if (text.includes('invalid login')) return 'E-mail ou mot de passe incorrect.';
  if (text.includes('already') && text.includes('registered')) return 'Cette adresse a déjà un compte : choisissez « J\'ai déjà un compte ».';
  if (text.includes('password') && text.includes('6')) return 'Le mot de passe doit avoir au moins 6 caractères.';
  if (text.includes('email not confirmed')) return "Adresse pas encore confirmée : ouvrez le message reçu par e-mail.";
  if (text.includes('valid email') || text.includes('invalid format')) return "Cette adresse e-mail n'est pas valide.";
  return message;
}

export async function getAccountInfo(): Promise<AccountInfo | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return { email: null, permanent: false };
  return { email: user.email ?? null, permanent: !user.is_anonymous };
}

// Transforme le compte anonyme en vrai compte : c'est le même utilisateur, donc ses données restent rattachées.
// Renvoie un message d'erreur, ou null si tout s'est bien passé.
export async function createAccount(email: string, password: string): Promise<string | null> {
  if (!supabase) return "Supabase n'est pas configuré.";
  if (!(await getUserId())) return 'Connexion à la base impossible. Vérifiez votre réseau.';

  const { data, error } = await supabase.auth.updateUser({ email: email.trim(), password });
  if (error) return readable(error.message);

  // Supabase répond « succès » même quand l'adresse attend une confirmation par e-mail.
  if (data.user?.new_email) {
    return (
      'Un message de confirmation a été envoyé à ' +
      data.user.new_email +
      '. Cliquez sur le lien reçu pour finir. (Pour une SAE, désactivez « Confirm email » dans Supabase.)'
    );
  }
  if (data.user?.is_anonymous) {
    return "Le compte n'a pas été converti. Vérifiez que le fournisseur « Email » est activé dans Supabase.";
  }

  void syncNow();
  return null;
}

async function fetchAll(table: string): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase!.from(table).select('*').range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

function withoutUser(row: Record<string, unknown>): Record<string, unknown> {
  const { id_user: _ignored, ...rest } = row;
  return rest;
}

// Se connecte à un compte existant, puis recopie ses données sur le téléphone.
// Les données du compte remplacent celles du téléphone.
// Si on change de compte (`leavingAccount`), les données de l'ancien compte sont retirées du téléphone
// (elles restent dans la base), pour ne pas se mélanger avec celles du nouveau.
export async function signInToAccount(
  email: string,
  password: string,
  leavingAccount = false,
): Promise<string | null> {
  if (!supabase) return "Supabase n'est pas configuré.";
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return readable(error.message);

  if (leavingAccount) {
    removeLocal('profil');
    removeLocal('reglage');
    removeLocal('observation');
    clearQueue();
  }

  try {
    const [profil, reglage, observation] = await Promise.all([
      fetchAll('profil'),
      fetchAll('reglage'),
      fetchAll('observation'),
    ]);
    if (profil.length > 0 || reglage.length > 0 || observation.length > 0) {
      clearQueue(); // ce qui attendait sur ce téléphone ne doit pas s'ajouter au compte
      if (profil[0]) writeLocal('profil', withoutUser(profil[0]));
      if (reglage[0]) writeLocal('reglage', withoutUser(reglage[0]));
      writeLocal('observation', observation.map(withoutUser));
    }
  } catch {
    return 'Connecté, mais les données du compte n\'ont pas pu être récupérées. Réessayez.';
  }
  void syncNow();
  return null;
}

// Se déconnecte et vide le téléphone (les données restent dans la base, rattachées au compte).
export async function signOutOfAccount(): Promise<void> {
  await supabase?.auth.signOut();
  removeLocal('profil');
  removeLocal('reglage');
  removeLocal('observation');
  clearQueue();
}