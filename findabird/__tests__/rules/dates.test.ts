import { dayKey, formatMonthYear, startOfWeek, weekNumber } from '@/lib/rules/dates';
import { isoLocal } from '../../test-utils/factories';

describe('formatMonthYear', () => {
  it('écrit le mois en français avec l\'année', () => {
    expect(formatMonthYear('2026-03-14')).toBe('mars 2026');
  });

  it.each([
    ['2026-01-05', 'janvier 2026'],
    ['2026-02-05', 'février 2026'],
    ['2026-08-05', 'août 2026'],
    ['2026-12-31', 'décembre 2026'],
  ])('%s -> %s', (iso, expected) => {
    expect(formatMonthYear(iso)).toBe(expected);
  });
});

describe('dayKey', () => {
  it('donne la même clé pour deux heures du même jour', () => {
    expect(dayKey(isoLocal(2026, 3, 14, 7, 0))).toBe(dayKey(isoLocal(2026, 3, 14, 22, 30)));
  });

  it('donne des clés différentes pour deux jours différents', () => {
    expect(dayKey(isoLocal(2026, 3, 14))).not.toBe(dayKey(isoLocal(2026, 3, 15)));
  });

  it('distingue deux mois ayant le même numéro de jour', () => {
    expect(dayKey(isoLocal(2026, 3, 14))).not.toBe(dayKey(isoLocal(2026, 4, 14)));
  });

  it('a la forme année-mois-jour (mois de 1 à 12)', () => {
    expect(dayKey(isoLocal(2026, 3, 4))).toBe('2026-3-4');
  });
});

describe('startOfWeek', () => {
  it('renvoie le lundi à minuit pour un mercredi', () => {
    const monday = startOfWeek(new Date(2026, 2, 18, 15, 45)); // mercredi 18 mars 2026
    expect(monday.getDay()).toBe(1);
    expect([monday.getFullYear(), monday.getMonth(), monday.getDate()]).toEqual([2026, 2, 16]);
    expect([monday.getHours(), monday.getMinutes(), monday.getSeconds()]).toEqual([0, 0, 0]);
  });

  it('renvoie le même jour quand on est déjà lundi', () => {
    expect(startOfWeek(new Date(2026, 2, 16, 9, 0)).getDate()).toBe(16);
  });

  it('renvoie le lundi précédent quand on est dimanche', () => {
    expect(startOfWeek(new Date(2026, 2, 22, 23, 59)).getDate()).toBe(16);
  });

  it('passe correctement au mois précédent', () => {
    const monday = startOfWeek(new Date(2026, 3, 2, 10, 0)); // jeudi 2 avril 2026
    expect([monday.getMonth(), monday.getDate()]).toEqual([2, 30]);
  });
});

describe('weekNumber', () => {
  it('reste identique toute la semaine, du lundi au dimanche', () => {
    const monday = weekNumber(new Date(2026, 2, 16, 0, 1));
    expect(weekNumber(new Date(2026, 2, 18, 12, 0))).toBe(monday);
    expect(weekNumber(new Date(2026, 2, 22, 23, 59))).toBe(monday);
  });

  it('augmente de 1 chaque lundi', () => {
    const before = weekNumber(new Date(2026, 2, 22, 23, 59));
    expect(weekNumber(new Date(2026, 2, 23, 0, 1))).toBe(before + 1);
  });
});
