// Petites fonctions sur les dates : statistiques, défi de la semaine, en-tête du profil.

const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

// « 2026-03-14 » -> « mars 2026 »
export function formatMonthYear(isoDate: string): string {
  const [year, month] = isoDate.split('-');
  return MONTHS[Number(month) - 1] + ' ' + year;
}

// Le jour d'une date, sous forme de texte : sert à compter les jours différents.
export function dayKey(isoDate: string): string {
  const date = new Date(isoDate);
  return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
}

// Le lundi à 0 h de la semaine en cours.
export function startOfWeek(now: Date): Date {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysSinceMonday = (monday.getDay() + 6) % 7; // getDay() : dimanche = 0, lundi = 1…
  monday.setDate(monday.getDate() - daysSinceMonday);
  return monday;
}

// Le numéro de la semaine en cours (il augmente de 1 chaque lundi).
export function weekNumber(now: Date): number {
  const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;
  return Math.floor(startOfWeek(now).getTime() / ONE_WEEK);
}
