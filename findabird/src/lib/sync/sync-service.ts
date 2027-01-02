import * as Network from 'expo-network';
import { AppState } from 'react-native';

import { saveCatalog } from '@/lib/data/catalog';
import { readLocal, removeLocal, writeLocal } from '@/lib/data/local-store';
import { CATALOG_TABLES } from '@/lib/data/types';
import { getUserId, supabase } from '@/lib/data/supabase';

import { OfflineSyncStrategy } from './offline-sync-strategy';
import { getQueue, removeFromQueue } from './sync-queue';
import type { SyncStrategy } from './sync-strategy';
import { SupabaseSyncStrategy } from './supabase-sync-strategy';

const WIPE_KEY = 'suppression_demandee';
const DOWNLOAD_KEY = 'dernier_telechargement';
const ONE_DAY = 24 * 60 * 60 * 1000;

const offline = new OfflineSyncStrategy();

// Choisit la stratégie qui convient à la situation du moment.
async function chooseStrategy(): Promise<SyncStrategy> {
  if (!supabase) return offline; // Supabase n'est pas encore configuré
  const network = await Network.getNetworkStateAsync();
  if (!network.isConnected) return offline; // pas de réseau
  const userId = await getUserId();
  if (!userId) return offline; // connexion au compte impossible
  
  return new SupabaseSyncStrategy(supabase, userId);
}

// Le déroulement d'une synchronisation. Il est le même quelle que soit la stratégie reçue.
async function synchronize(strategy: SyncStrategy): Promise<void> {
  // 1. Une demande « Supprimer mes données » passe avant tout le reste.
  if (readLocal(WIPE_KEY, false)) {
    const wiped = await strategy.wipe();
    if (!wiped) return;
    removeLocal(WIPE_KEY);
  }

  // 2. On envoie ce qui attend. Ce qui est bien arrivé sort de la file, le reste y reste.
  for (const change of getQueue()) {
    const sent = await strategy.push(change);
    if (sent) removeFromQueue(change);
  }

  // 3. Une fois par jour au plus, on télécharge le catalogue.
  if (Date.now() - readLocal(DOWNLOAD_KEY, 0) < ONE_DAY) return;
  let complete = true;
  for (const table of CATALOG_TABLES) {
    const rows = await strategy.pull(table);
    if (rows) {
      saveCatalog(table, rows);
    } else {
      complete = false;
    }
  }
  if (complete) writeLocal(DOWNLOAD_KEY, Date.now());
}

let running = false;
let askedAgain = false;

// À appeler chaque fois qu'il y a peut-être quelque chose à synchroniser.
// Sans danger si on l'appelle trop souvent.
export async function syncNow(): Promise<void> {
  if (running) {
    askedAgain = true; // une synchronisation est déjà en cours donc on va refaire une fois qu'elle sera terminée
    return;
  }
  running = true;
  try {
    await synchronize(await chooseStrategy());
  } catch (error) {
    console.warn('Synchronisation interrompue', error);
  }
  running = false;
  if (askedAgain) {
    askedAgain = false;
    void syncNow();
  }
}

// Note qu'il faudra effacer les données de l'utilisateur dans la base
// à la prochaine synchronisation.
export function requestWipe(): void {
  writeLocal(WIPE_KEY, true);
}

// À appeler une seule fois, au lancement de l'appli. Renvoie la fonction qui arrête tout.
export function startSync(): () => void {
  void syncNow();
  const network = Network.addNetworkStateListener((state) => {
    if (state.isConnected) void syncNow(); // le réseau vient de revenir
  });
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') void syncNow(); // l'appli revient à l'écran
  });
  return () => {
    network.remove();
    appState.remove();
  };
}
