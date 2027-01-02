import type { BadgeType } from '@/lib/data/types';
import { isBadgeUnlocked } from '@/lib/rules/badges';
import {
  birdsMap,
  isoLocal,
  makeBadge,
  makeBird,
  makeObservation,
} from '../../test-utils/factories';

const noBirds = birdsMap();

describe('isBadgeUnlocked : type « observations »', () => {
  const badge = makeBadge({ type_badge: 'observations', seuil_badge: 3 });

  it('reste verrouillé sous le seuil', () => {
    const obs = [makeObservation(), makeObservation()];
    expect(isBadgeUnlocked(badge, obs, noBirds)).toBe(false);
  });

  it('se débloque exactement au seuil', () => {
    const obs = [makeObservation(), makeObservation(), makeObservation()];
    expect(isBadgeUnlocked(badge, obs, noBirds)).toBe(true);
  });

  it('reste verrouillé sans observation', () => {
    expect(isBadgeUnlocked(badge, [], noBirds)).toBe(false);
  });
});

describe('isBadgeUnlocked : type « especes »', () => {
  const badge = makeBadge({ type_badge: 'especes', seuil_badge: 2 });

  it('compte les espèces différentes', () => {
    const same = [makeObservation({ id_oiseau: 'A' }), makeObservation({ id_oiseau: 'A' })];
    expect(isBadgeUnlocked(badge, same, noBirds)).toBe(false);

    const two = [makeObservation({ id_oiseau: 'A' }), makeObservation({ id_oiseau: 'B' })];
    expect(isBadgeUnlocked(badge, two, noBirds)).toBe(true);
  });
});

describe('isBadgeUnlocked : type « sorties »', () => {
  const badge = makeBadge({ type_badge: 'sorties', seuil_badge: 2 });

  it('compte les jours différents', () => {
    const oneDay = [
      makeObservation({ date_observation: isoLocal(2026, 3, 14, 8) }),
      makeObservation({ date_observation: isoLocal(2026, 3, 14, 17) }),
    ];
    expect(isBadgeUnlocked(badge, oneDay, noBirds)).toBe(false);

    const twoDays = [
      makeObservation({ date_observation: isoLocal(2026, 3, 14) }),
      makeObservation({ date_observation: isoLocal(2026, 3, 15) }),
    ];
    expect(isBadgeUnlocked(badge, twoDays, noBirds)).toBe(true);
  });
});

describe('isBadgeUnlocked : type « matinal »', () => {
  const badge = makeBadge({ type_badge: 'matinal', seuil_badge: 2, param_badge: '8' });

  it('ne compte que les observations faites avant l\'heure donnée', () => {
    const obs = [
      makeObservation({ date_observation: isoLocal(2026, 3, 14, 6, 30) }),
      makeObservation({ date_observation: isoLocal(2026, 3, 15, 8, 0) }), // 8 h pile : pas avant 8 h
      makeObservation({ date_observation: isoLocal(2026, 3, 16, 14, 0) }),
    ];
    expect(isBadgeUnlocked(badge, obs, noBirds)).toBe(false);
  });

  it('se débloque avec assez d\'observations matinales', () => {
    const obs = [
      makeObservation({ date_observation: isoLocal(2026, 3, 14, 6, 30) }),
      makeObservation({ date_observation: isoLocal(2026, 3, 15, 7, 59) }),
    ];
    expect(isBadgeUnlocked(badge, obs, noBirds)).toBe(true);
  });
});

describe('isBadgeUnlocked : type « famille »', () => {
  const bleue = makeBird('Cyanistes caeruleus', 'Mésange bleue');
  const charbonniere = makeBird('Parus major', 'Mésange charbonnière');
  const merle = makeBird('Turdus merula', 'Merle noir');
  const birds = birdsMap(bleue, charbonniere, merle);
  const badge = makeBadge({ type_badge: 'famille', seuil_badge: 2, param_badge: 'Mésange' });

  it('compte les espèces différentes de la famille', () => {
    const obs = [
      makeObservation({ id_oiseau: 'Cyanistes caeruleus' }),
      makeObservation({ id_oiseau: 'Turdus merula' }),
    ];
    expect(isBadgeUnlocked(badge, obs, birds)).toBe(false);
  });

  it('se débloque avec deux mésanges différentes', () => {
    const obs = [
      makeObservation({ id_oiseau: 'Cyanistes caeruleus' }),
      makeObservation({ id_oiseau: 'Parus major' }),
    ];
    expect(isBadgeUnlocked(badge, obs, birds)).toBe(true);
  });

  it('reste verrouillé quand param_badge est vide (null)', () => {
    const noParam = makeBadge({ type_badge: 'famille', seuil_badge: 1, param_badge: null });
    const obs = [makeObservation({ id_oiseau: 'Cyanistes caeruleus' })];
    expect(isBadgeUnlocked(noParam, obs, birds)).toBe(false);
  });
});

describe('isBadgeUnlocked : type inconnu', () => {
  it('reste verrouillé au lieu de planter', () => {
    const badge = makeBadge({ type_badge: 'nocturne' as BadgeType, seuil_badge: 0 });
    expect(isBadgeUnlocked(badge, [makeObservation()], noBirds)).toBe(false);
  });
});
