import type { BirdColors } from '@/constants/bird-shapes';

// Chaque type a exactement les champs de la table Supabase du même nom.
// Un objet enregistré sur le téléphone peut donc être envoyé à la base tel quel.

/* ----- Les données de chaque utilisateur : le téléphone écrit, la base reçoit ----- */

export type UserTable = 'profil' | 'reglage' | 'observation';
export const USER_TABLES: UserTable[] = ['profil', 'reglage', 'observation'];

export type Profile = {
  nom_user: string;
  titre_user: string; // « Observatrice », « Observateur »…
  date_inscription_user: string; // date au format AAAA-MM-JJ
};

export type Settings = {
  region_reglage: string;
  saison_reglage: boolean;
  notif_rare_reglage: boolean;
  notif_migrateurs_reglage: boolean;
  notif_sortie_reglage: boolean;
  partage_reglage: boolean;
  floutage_reglage: boolean;
  format_export_reglage: string; // 'csv' ou 'json'
};

export type Observation = {
  id_observation: string;
  id_oiseau: string;
  date_observation: string; // date et heure au format ISO
  latitude_observation: number | null;
  longitude_observation: number | null;
  score_observation: number | null; // confiance du modèle, entre 0 et 1
};

/* ----- Le catalogue, commun à tous : le téléphone ne fait que le télécharger ----- */

export type CatalogTable = 'oiseau' | 'badge' | 'defi';
export const CATALOG_TABLES: CatalogTable[] = ['oiseau', 'badge', 'defi'];

export type Bird = {
  id_oiseau: string; // nom scientifique
  label_oiseau: string; // nom de la classe dans le modèle (en anglais)
  nom_oiseau: string; // nom français
  couleurs_oiseau: BirdColors | null;
};

export type BadgeType = 'observations' | 'especes' | 'sorties' | 'matinal' | 'famille';

export type Badge = {
  id_badge: string;
  nom_badge: string;
  icone_badge: string; // nom d'une icône Ionicons
  type_badge: BadgeType; // la règle à appliquer
  seuil_badge: number; // le nombre à atteindre
  param_badge: string | null; // précision pour la règle (une heure, une liste de mots…)
  ordre_badge: number;
};

export type Challenge = {
  id_defi: string;
  texte_defi: string;
  famille_defi: string; // ex. « Mésange », ou plusieurs mots séparés par des virgules
  objectif_defi: number;
  ordre_defi: number;
};
