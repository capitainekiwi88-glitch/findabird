import 'expo-sqlite/localStorage/install';

// Stockage local : à chaque clé correspond un texte JSON, gardé dans une petite base SQLite
// sur le téléphone. Toutes les lectures et écritures locales de l'appli passent par ces
// trois fonctions.

const PREFIX = 'findabird.';

export function readLocal<T>(key: string, fallback: T): T {
  const text = localStorage.getItem(PREFIX + key);
  if (text === null) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export function writeLocal<T>(key: string, value: T): void {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export function removeLocal(key: string): void {
  localStorage.removeItem(PREFIX + key);
}
