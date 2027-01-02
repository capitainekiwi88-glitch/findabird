import { act, renderHook } from '@testing-library/react-native';
import { useFocusEffect } from 'expo-router';

import { formatDayFR, normalizeText, useCarnetData } from '@/hooks/use-carnet-data';
import { getBirds } from '@/lib/data/catalog';
import { getObservations, getProfile } from '@/lib/data/user-data';
import { isoLocal, makeObservation } from '../../test-utils/factories';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));
jest.mock('@/lib/data/catalog');
jest.mock('@/lib/data/user-data');

const colors = { calotte: '#4A6FC4' };

// Un petit catalogue de test (dans le désordre, pour vérifier le tri).
const CATALOG = [
  { id_oiseau: 'Turdus merula', label_oiseau: 'Eurasian blackbird', nom_oiseau: 'Merle noir', couleurs_oiseau: null },
  { id_oiseau: 'Cyanistes caeruleus', label_oiseau: 'Eurasian blue tit', nom_oiseau: 'Mésange bleue', couleurs_oiseau: colors },
  { id_oiseau: 'Parus major', label_oiseau: 'Great tit', nom_oiseau: 'Mésange charbonnière', couleurs_oiseau: null },
  { id_oiseau: 'Erithacus rubecula', label_oiseau: 'European robin', nom_oiseau: 'Rouge-gorge familier', couleurs_oiseau: null },
];

let observations: ReturnType<typeof makeObservation>[] = [];

beforeEach(() => {
  observations = [];
  jest.mocked(getBirds).mockReturnValue(CATALOG as never);
  jest.mocked(getObservations).mockImplementation(() => observations);
  jest.mocked(getProfile).mockReturnValue({
    nom_user: 'Camille Martin',
    titre_user: 'Observatrice',
    date_inscription_user: '2026-01-01',
  });
});

describe('normalizeText', () => {
  it('passe en minuscules', () => {
    expect(normalizeText('MERLE')).toBe('merle');
  });

  it('enlève les accents pour que « mesange » trouve « Mésange »', () => {
    expect(normalizeText('Mésange bleue')).toBe('mesange bleue');
    expect(normalizeText('Rouge-gorge')).toBe('rouge-gorge');
    expect(normalizeText('Pie-grièche écorcheur')).toBe('pie-grieche ecorcheur');
  });

  it('laisse une chaîne vide telle quelle', () => {
    expect(normalizeText('')).toBe('');
  });
});

describe('formatDayFR', () => {
  it('écrit la date en français', () => {
    expect(formatDayFR(isoLocal(2026, 3, 14))).toBe('14 mars 2026');
  });

  it('rend un tiret quand il n\'y a pas de date', () => {
    expect(formatDayFR(undefined)).toBe('—');
    expect(formatDayFR('')).toBe('—');
  });
});

describe('useCarnetData', () => {
  it('sans observation : aucune espèce vue, tout le catalogue à découvrir, trié par nom', async () => {
    const { result } = await renderHook(() => useCarnetData());
    expect(result.current.seenCount).toBe(0);
    expect(result.current.since).toBeNull();
    expect(result.current.recent).toEqual([]);
    expect(result.current.species.map((s) => s.name)).toEqual([
      'Merle noir',
      'Mésange bleue',
      'Mésange charbonnière',
      'Rouge-gorge familier',
    ]);
    expect(result.current.species.every((s) => !s.discovered && s.count === 0)).toBe(true);
  });

  it('donne le prénom du profil', async () => {
    const { result } = await renderHook(() => useCarnetData());
    expect(result.current.firstName).toBe('Camille');
  });

  it('compte les observations par espèce et retient la première date', async () => {
    observations = [
      makeObservation({ id_oiseau: 'Parus major', date_observation: isoLocal(2026, 3, 20) }),
      makeObservation({ id_oiseau: 'Parus major', date_observation: isoLocal(2026, 3, 10) }),
      makeObservation({ id_oiseau: 'Parus major', date_observation: isoLocal(2026, 3, 15) }),
    ];
    const { result } = await renderHook(() => useCarnetData());
    const tit = result.current.species.find((s) => s.id === 'Parus major')!;
    expect(tit.discovered).toBe(true);
    expect(tit.count).toBe(3);
    expect(tit.firstSeen).toBe(isoLocal(2026, 3, 10));
    expect(result.current.seenCount).toBe(1);
  });

  it('met les espèces vues en premier (les plus observées d\'abord), puis les autres', async () => {
    observations = [
      makeObservation({ id_oiseau: 'Turdus merula' }),
      makeObservation({ id_oiseau: 'Cyanistes caeruleus' }),
      makeObservation({ id_oiseau: 'Cyanistes caeruleus' }),
    ];
    const { result } = await renderHook(() => useCarnetData());
    expect(result.current.species.map((s) => s.id)).toEqual([
      'Cyanistes caeruleus', // 2 observations
      'Turdus merula', // 1 observation
      'Parus major', // à découvrir, par ordre alphabétique
      'Erithacus rubecula',
    ]);
  });

  it('prépare un texte de recherche sans accents ni majuscules (noms français, latin, anglais)', async () => {
    const { result } = await renderHook(() => useCarnetData());
    const bleue = result.current.species.find((s) => s.id === 'Cyanistes caeruleus')!;
    expect(bleue.search).toContain('mesange bleue');
    expect(bleue.search).toContain('cyanistes caeruleus');
    expect(bleue.search).toContain('eurasian blue tit');
  });

  it('garde les couleurs de l\'espèce', async () => {
    const { result } = await renderHook(() => useCarnetData());
    expect(result.current.species.find((s) => s.id === 'Cyanistes caeruleus')!.colors).toEqual(colors);
  });

  it('écrit « depuis le » avec la date de la toute première observation', async () => {
    observations = [
      makeObservation({ date_observation: isoLocal(2026, 5, 2) }),
      makeObservation({ date_observation: isoLocal(2026, 3, 14) }),
    ];
    const { result } = await renderHook(() => useCarnetData());
    expect(result.current.since).toBe('14 mars 2026');
  });

  it('liste les 5 dernières observations, la plus récente d\'abord', async () => {
    observations = Array.from({ length: 7 }, (_, i) =>
      makeObservation({ id_oiseau: 'Turdus merula', date_observation: isoLocal(2026, 3, i + 1) }),
    );
    const { result } = await renderHook(() => useCarnetData());
    expect(result.current.recent).toHaveLength(5);
    expect(result.current.recent[0].id).toBe(observations[6].id_observation);
    expect(result.current.recent[0].name).toBe('Merle noir');
  });

  it('écrit « Aujourd\'hui » et « Hier » pour les observations récentes', async () => {
    const now = new Date();
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 18, 40);
    observations = [
      makeObservation({ id_oiseau: 'Turdus merula', date_observation: now.toISOString() }),
      makeObservation({ id_oiseau: 'Parus major', date_observation: yesterday.toISOString() }),
    ];
    const { result } = await renderHook(() => useCarnetData());
    const [latest, previous] = result.current.recent;
    expect(latest.when.startsWith("Aujourd'hui, ")).toBe(true);
    expect(previous.when).toBe('Hier, 18 h 40');
  });

  it('écrit le jour et le mois pour une observation plus ancienne', async () => {
    observations = [makeObservation({ id_oiseau: 'Turdus merula', date_observation: isoLocal(2020, 3, 2, 9, 5) })];
    const { result } = await renderHook(() => useCarnetData());
    expect(result.current.recent[0].when).toBe('2 mars, 9 h 05');
  });

  it('affiche l\'identifiant quand l\'espèce n\'est plus au catalogue', async () => {
    observations = [makeObservation({ id_oiseau: 'Espece disparue' })];
    const { result } = await renderHook(() => useCarnetData());
    expect(result.current.recent[0].name).toBe('Espece disparue');
    expect(result.current.recent[0].colors).toBeNull();
  });

  it('relit les données au retour sur l\'écran, mais pas au tout premier affichage', async () => {
    const { result } = await renderHook(() => useCarnetData());
    const onFocus = jest.mocked(useFocusEffect).mock.calls.at(-1)![0] as () => void;
    const loadsBefore = jest.mocked(getObservations).mock.calls.length;

    // Premier affichage : les données viennent d'être calculées, rien à refaire.
    await act(async () => onFocus());
    expect(jest.mocked(getObservations).mock.calls.length).toBe(loadsBefore);
    expect(result.current.seenCount).toBe(0);

    // L'utilisateur ajoute une observation puis revient sur l'écran.
    observations = [makeObservation({ id_oiseau: 'Turdus merula' })];
    await act(async () => onFocus());
    expect(result.current.seenCount).toBe(1);
  });
});
