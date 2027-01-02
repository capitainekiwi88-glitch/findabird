// « Samedi 2 janvier »
export const formatDateFR = (date: Date = new Date()) => {
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

// « aujourd'hui », « hier », « il y a 3 jours »
export const ago = (d: number) => (d === 0 ? "aujourd'hui" : d === 1 ? 'hier' : `il y a ${d} jours`);
