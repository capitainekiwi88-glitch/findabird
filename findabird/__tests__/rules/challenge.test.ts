import { getChallengeBirds, getCurrentChallenge } from '@/lib/rules/challenge';
import { weekNumber } from '@/lib/rules/dates';
import {
  birdsMap,
  isoLocal,
  makeBird,
  makeChallenge,
  makeObservation,
} from '../../test-utils/factories';

describe('getCurrentChallenge', () => {
  const challenges = [
    makeChallenge({ id_defi: 'a' }),
    makeChallenge({ id_defi: 'b' }),
    makeChallenge({ id_defi: 'c' }),
  ];

  it('rend null sans défi', () => {
    expect(getCurrentChallenge([], new Date(2026, 2, 18))).toBeNull();
  });

  it('rend le même défi toute la semaine', () => {
    const monday = getCurrentChallenge(challenges, new Date(2026, 2, 16, 0, 1));
    expect(getCurrentChallenge(challenges, new Date(2026, 2, 22, 23, 0))).toBe(monday);
  });

  it('passe au défi suivant chaque lundi, puis recommence au début', () => {
    const start = new Date(2026, 2, 16, 12);
    const index = weekNumber(start) % challenges.length;
    expect(getCurrentChallenge(challenges, start)).toBe(challenges[index]);

    const nextWeek = new Date(2026, 2, 23, 12);
    expect(getCurrentChallenge(challenges, nextWeek)).toBe(challenges[(index + 1) % 3]);

    const threeWeeksLater = new Date(2026, 3, 6, 12);
    expect(getCurrentChallenge(challenges, threeWeeksLater)).toBe(challenges[index]);
  });
});

describe('getChallengeBirds', () => {
  const now = new Date(2026, 2, 18, 12); // mercredi 18 mars 2026
  const bleue = makeBird('Cyanistes caeruleus', 'Mésange bleue');
  const charbonniere = makeBird('Parus major', 'Mésange charbonnière');
  const noire = makeBird('Periparus ater', 'Mésange noire');
  const merle = makeBird('Turdus merula', 'Merle noir');
  const birds = birdsMap(bleue, charbonniere, noire, merle);
  const challenge = makeChallenge({ famille_defi: 'Mésange', objectif_defi: 2 });

  it('ne compte que les observations depuis lundi', () => {
    const observations = [
      makeObservation({ id_oiseau: 'Cyanistes caeruleus', date_observation: isoLocal(2026, 3, 13) }), // vendredi dernier
      makeObservation({ id_oiseau: 'Parus major', date_observation: isoLocal(2026, 3, 17) }),
    ];
    expect(getChallengeBirds(challenge, observations, birds, now)).toEqual([charbonniere]);
  });

  it('compte le lundi à minuit pile', () => {
    const observations = [
      makeObservation({ id_oiseau: 'Parus major', date_observation: isoLocal(2026, 3, 16, 0, 0) }),
    ];
    expect(getChallengeBirds(challenge, observations, birds, now)).toEqual([charbonniere]);
  });

  it('ignore les espèces hors famille', () => {
    const observations = [
      makeObservation({ id_oiseau: 'Turdus merula', date_observation: isoLocal(2026, 3, 17) }),
    ];
    expect(getChallengeBirds(challenge, observations, birds, now)).toEqual([]);
  });

  it('s\'arrête à l\'objectif du défi', () => {
    const observations = [
      makeObservation({ id_oiseau: 'Cyanistes caeruleus', date_observation: isoLocal(2026, 3, 16, 9) }),
      makeObservation({ id_oiseau: 'Parus major', date_observation: isoLocal(2026, 3, 17, 9) }),
      makeObservation({ id_oiseau: 'Periparus ater', date_observation: isoLocal(2026, 3, 18, 9) }),
    ];
    expect(getChallengeBirds(challenge, observations, birds, now)).toHaveLength(2);
  });
});
