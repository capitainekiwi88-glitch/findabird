import * as Crypto from 'expo-crypto';

import { readLocal, removeLocal, writeLocal } from '@/lib/data/local-store';
import {
  addObservation,
  DEFAULT_SETTINGS,
  deleteUserData,
  getObservations,
  getProfile,
  getSettings,
  hasProfile,
  saveProfile,
  saveSettings,
} from '@/lib/data/user-data';
import { clearQueue, enqueue } from '@/lib/sync/sync-queue';
import { requestWipe, syncNow } from '@/lib/sync/sync-service';

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn() }));
jest.mock('@/lib/data/local-store');
jest.mock('@/lib/sync/sync-queue');
jest.mock('@/lib/sync/sync-service');

// Un faux « stockage du téléphone » en mémoire.
const store = new Map<string, unknown>();
let uuidCounter = 0;

beforeEach(() => {
  jest.clearAllMocks();
  store.clear();
  uuidCounter = 0;
  jest.mocked(readLocal).mockImplementation(((key: string, fallback: unknown) =>
    store.has(key) ? store.get(key) : fallback) as typeof readLocal);
  jest.mocked(writeLocal).mockImplementation((key: string, value: unknown) => {
    store.set(key, value);
  });
  jest.mocked(removeLocal).mockImplementation((key: string) => {
    store.delete(key);
  });
  jest.mocked(Crypto.randomUUID).mockImplementation(() => 'uuid-' + ++uuidCounter);
});

describe('profil', () => {
  it('hasProfile est faux au premier lancement', () => {
    expect(hasProfile()).toBe(false);
  });

  it('getProfile crée un profil « Utilisateur » s\'il n\'existe pas', () => {
    const profile = getProfile();
    expect(profile.nom_user).toBe('Utilisateur');
    expect(profile.titre_user).toBe('Observatrice');
    expect(profile.date_inscription_user).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(hasProfile()).toBe(true);
  });

  it('le profil créé est aussi mis dans la file d\'envoi', () => {
    getProfile();
    expect(enqueue).toHaveBeenCalledWith('profil', 'moi', expect.objectContaining({ nom_user: 'Utilisateur' }));
    expect(syncNow).toHaveBeenCalled();
  });

  it('getProfile rend le profil déjà enregistré sans en recréer un', () => {
    const saved = { nom_user: 'Camille', titre_user: 'Observateur', date_inscription_user: '2026-01-02' };
    saveProfile(saved);
    jest.clearAllMocks();
    expect(getProfile()).toEqual(saved);
    expect(enqueue).not.toHaveBeenCalled();
  });

  it('saveProfile écrit sur le téléphone puis dans la file, puis tente l\'envoi', () => {
    const saved = { nom_user: 'Léa', titre_user: 'Observatrice', date_inscription_user: '2026-02-03' };
    saveProfile(saved);
    expect(writeLocal).toHaveBeenCalledWith('profil', saved);
    expect(enqueue).toHaveBeenCalledWith('profil', 'moi', saved);
    expect(syncNow).toHaveBeenCalledTimes(1);
  });
});

describe('réglages', () => {
  it('rend les réglages par défaut tant que rien n\'est enregistré', () => {
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('mélange les réglages enregistrés avec les valeurs par défaut', () => {
    store.set('reglage', { partage_reglage: false });
    const settings = getSettings();
    expect(settings.partage_reglage).toBe(false);
    expect(settings.floutage_reglage).toBe(DEFAULT_SETTINGS.floutage_reglage);
  });

  it('saveSettings écrit, met en file et relit la même chose', () => {
    const settings = { ...DEFAULT_SETTINGS, notif_sortie_reglage: true };
    saveSettings(settings);
    expect(writeLocal).toHaveBeenCalledWith('reglage', settings);
    expect(enqueue).toHaveBeenCalledWith('reglage', 'moi', settings);
    expect(getSettings()).toEqual(settings);
  });
});

describe('observations', () => {
  it('getObservations rend une liste vide au départ', () => {
    expect(getObservations()).toEqual([]);
  });

  it('addObservation crée une observation complète, sans position', () => {
    const observation = addObservation('Parus major', 0.87);
    expect(observation).toEqual({
      id_observation: 'uuid-1',
      id_oiseau: 'Parus major',
      date_observation: expect.any(String),
      latitude_observation: null,
      longitude_observation: null,
      score_observation: 0.87,
    });
    expect(new Date(observation.date_observation).getTime()).not.toBeNaN();
  });

  it('addObservation garde la position quand elle est donnée', () => {
    const observation = addObservation('Parus major', 0.9, { latitude: 49.12, longitude: 6.17 });
    expect(observation.latitude_observation).toBe(49.12);
    expect(observation.longitude_observation).toBe(6.17);
  });

  it('accepte un score nul (saisie manuelle)', () => {
    expect(addObservation('Parus major', null).score_observation).toBeNull();
  });

  it('ajoute à la suite des observations déjà enregistrées', () => {
    addObservation('A', 0.5);
    addObservation('B', 0.6);
    expect(getObservations().map((o) => o.id_oiseau)).toEqual(['A', 'B']);
  });

  it('met l\'observation dans la file d\'envoi avec son identifiant', () => {
    const observation = addObservation('A', 0.5);
    expect(enqueue).toHaveBeenCalledWith('observation', observation.id_observation, observation);
    expect(syncNow).toHaveBeenCalled();
  });
});

describe('deleteUserData', () => {
  it('efface tout, demande le nettoyage de la base et repart d\'un profil vide', () => {
    saveProfile({ nom_user: 'Camille', titre_user: 'Observateur', date_inscription_user: '2026-01-02' });
    addObservation('A', 0.5);
    store.set('reglage', { partage_reglage: false });

    deleteUserData();

    expect(removeLocal).toHaveBeenCalledWith('profil');
    expect(removeLocal).toHaveBeenCalledWith('reglage');
    expect(removeLocal).toHaveBeenCalledWith('observation');
    expect(clearQueue).toHaveBeenCalled();
    expect(requestWipe).toHaveBeenCalled();
    expect(getObservations()).toEqual([]);
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
    expect(getProfile().nom_user).toBe('Utilisateur');
  });
});
