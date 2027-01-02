import * as Crypto from 'expo-crypto';

import { clearQueue, enqueue } from '@/lib/sync/sync-queue';
import { requestWipe, syncNow } from '@/lib/sync/sync-service';

import { readLocal, removeLocal, writeLocal } from './local-store';
import type { Observation, Profile, Settings, UserTable } from './types';

// Les données de l'utilisateur : profil, réglages, observations.
// Règle unique : on écrit TOUJOURS sur le téléphone d'abord, puis on met la modification
// dans la file d'attente.

const ME = 'moi'; // profil et réglages : une seule ligne par téléphone

export const DEFAULT_SETTINGS: Settings = {
  region_reglage: "Europe de l'Ouest",
  saison_reglage: true,
  notif_rare_reglage: true,
  notif_migrateurs_reglage: true,
  notif_sortie_reglage: false,
  partage_reglage: true,
  floutage_reglage: true,
  format_export_reglage: 'csv',
};

function queueForSync(table: UserTable, id: string, row: object): void {
  enqueue(table, id, row);
  // On tente l'envoi tout de suite ; sans réseau, la modification attend dans la file.
  void syncNow();
}

/* ----- Profil ----- */

export function hasProfile(): boolean {
  return readLocal<Profile | null>('profil', null) !== null;
}

export function saveProfile(profile: Profile): void {
  writeLocal('profil', profile);
  queueForSync('profil', ME, profile);
}

function createEmptyProfile(): Profile {
  const profile: Profile = {
    nom_user: 'Utilisateur',
    titre_user: 'Observatrice',
    date_inscription_user: new Date().toISOString().slice(0, 10), // AAAA-MM-JJ
  };
  saveProfile(profile);
  return profile;
}

// Lit le profil. S'il n'existe pas encore (premier lancement), un profil vide est créé.
export function getProfile(): Profile {
  return readLocal<Profile | null>('profil', null) ?? createEmptyProfile();
}

/* ----- Réglages ----- */

export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...readLocal<Partial<Settings>>('reglage', {}) };
}

export function saveSettings(settings: Settings): void {
  writeLocal('reglage', settings);
  queueForSync('reglage', ME, settings);
}

/* ----- Observations ----- */

export function getObservations(): Observation[] {
  return readLocal<Observation[]>('observation', []);
}

type Position = { latitude: number; longitude: number };

export function addObservation(
  birdId: string,
  score: number | null,
  position?: Position,
): Observation {
  const observation: Observation = {
    // L'identifiant est créé sur le téléphone : il sera le même dans la base.
    id_observation: Crypto.randomUUID(),
    id_oiseau: birdId,
    date_observation: new Date().toISOString(),
    latitude_observation: position ? position.latitude : null,
    longitude_observation: position ? position.longitude : null,
    score_observation: score,
  };
  writeLocal('observation', [...getObservations(), observation]);
  queueForSync('observation', observation.id_observation, observation);
  return observation;
}

/* ----- Tout effacer ----- */

export function deleteUserData(): void {
  removeLocal('profil');
  removeLocal('reglage');
  removeLocal('observation');
  clearQueue(); // ce qui attendait n'a plus de raison de partir
  requestWipe(); // la base sera vidée à la prochaine synchronisation
  createEmptyProfile(); // on repart tout de suite avec un profil vide
}

// Correction IA

export function changeObservationBird(observationId: string, birdId: string): void {
  const list = getObservations().map((o) =>
    o.id_observation === observationId ? { ...o, id_oiseau: birdId, score_observation: null } : o,
  );
  writeLocal('observation', list);
  const changed = list.find((o) => o.id_observation === observationId);
  if (changed) queueForSync('observation', changed.id_observation, changed);
}