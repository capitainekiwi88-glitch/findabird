import { writeLocal } from './local-store';
import type { Observation } from './types';
import { hasProfile, saveProfile } from './user-data';

// Données de tests : le profil de la maquette
// (Camille Martin, 48 espèces, 212 observations, 31 sorties).
// Elles sont installées une seule fois, au tout premier lancement, tant que l'appli
// n'enregistre pas de vraies observations. Les fausses observations restent sur le
// téléphone : elles ne sont jamais envoyées à Supabase.

// Mésange bleue et mésange charbonnière, vues aujourd'hui.
const TODAY_BIRDS = ['Cyanistes caeruleus', 'Parus major'];

// 46 autres espèces
const OTHER_BIRDS = [
  'Erithacus rubecula', 'Turdus merula', 'Passer domesticus', 'Fringilla coelebs',
  'Carduelis carduelis', 'Pica pica', 'Corvus corone', 'Sturnus vulgaris', 'Columba palumbus',
  'Columba livia', 'Streptopelia decaocto', 'Garrulus glandarius', 'Picus viridis',
  'Dendrocopos major', 'Sitta europaea', 'Troglodytes troglodytes', 'Prunella modularis',
  'Turdus philomelos', 'Sylvia atricapilla', 'Phylloscopus collybita', 'Phoenicurus ochruros',
  'Motacilla alba', 'Chloris chloris', 'Aegithalos caudatus', 'Certhia brachydactyla',
  'Regulus regulus', 'Hirundo rustica', 'Delichon urbicum', 'Apus apus', 'Alauda arvensis',
  'Falco tinnunculus', 'Buteo buteo', 'Accipiter nisus', 'Strix aluco', 'Anas platyrhynchos',
  'Cygnus olor', 'Ardea cinerea', 'Fulica atra', 'Gallinula chloropus', 'Podiceps cristatus',
  'Phalacrocorax carbo', 'Chroicocephalus ridibundus', 'Alcedo atthis', 'Corvus monedula',
  'Corvus frugilegus', 'Emberiza citrinella',
];

function demoObservation(id: number, birdId: string, daysAgo: number, hour: number): Observation {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, 12, 0, 0);
  return {
    id_observation: 'demo-' + id,
    id_oiseau: birdId,
    date_observation: date.toISOString(),
    latitude_observation: null,
    longitude_observation: null,
    score_observation: null,
  };
}

export function installDemoData(): void {
  if (hasProfile()) return; // déjà installé, ou l'utilisateur a déjà son propre profil

  saveProfile({
    nom_user: 'Camille Martin',
    titre_user: 'Observatrice',
    date_inscription_user: '2026-03-14',
  });

  const observations: Observation[] = [];

  // La sortie d'aujourd'hui : les deux mésanges du défi de la semaine.
  TODAY_BIRDS.forEach((birdId, index) => {
    observations.push(demoObservation(index, birdId, 0, 8));
  });

  // 30 sorties plus anciennes, une tous les 9 jours :
  // 210 observations réparties sur les 46 autres espèces.
  for (let i = 0; i < 210; i++) {
    const daysAgo = 9 * (1 + (i % 30));
    const hour = 6 + 2 * (i % 6); // 6 h, 8 h, 10 h… 16 h
    observations.push(demoObservation(2 + i, OTHER_BIRDS[i % OTHER_BIRDS.length], daysAgo, hour));
  }

  // Écriture directe sur le téléphone, sans passer par la file d'attente.
  writeLocal('observation', observations);
}
