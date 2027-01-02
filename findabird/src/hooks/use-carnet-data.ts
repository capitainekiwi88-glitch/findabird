import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import type { BirdColors } from '@/constants/bird-shapes';
import { getBirds } from '@/lib/data/catalog';
import { getObservations, getProfile } from '@/lib/data/user-data';

// Tout ce que l'Accueil et le Carnet affichent, calculé à partir des vraies observations.

export type CarnetSpecies = {
  id: string; // nom scientifique
  name: string; // nom français
  colors: BirdColors | null;
  discovered: boolean;
  count: number;
  firstSeen?: string; // date ISO de la première observation
  search: string; // nom + nom scientifique + nom anglais, sans accents ni majuscules
};

export type RecentObservation = {
  id: string;
  name: string;
  colors: BirdColors | null;
  when: string; // texte prêt à afficher
};

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

// « Aujourd'hui, 8 h 12 », « Hier, 18 h 40 » ou « 2 mars, 9 h 05 ».
function formatWhen(iso: string): string {
  const date = new Date(iso);
  const time = date.getHours() + ' h ' + String(date.getMinutes()).padStart(2, '0');
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / DAY);
  if (days === 0) return "Aujourd'hui, " + time;
  if (days === 1) return 'Hier, ' + time;
  const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(date);
  return day + ', ' + time;
}

// Enlève les majuscules et les accents, pour que « mesange » trouve « Mésange ».
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Le catalogue ne change presque jamais : on le prépare une seule fois par lancement de l'appli
// (lecture du stockage, tri, texte de recherche), au lieu de le refaire à chaque ouverture du Carnet.
type BaseBird = { id: string; name: string; colors: BirdColors | null; search: string };
let baseCache: { list: BaseBird[]; byId: Map<string, BaseBird> } | null = null;

function getBase() {
  if (!baseCache || baseCache.list.length === 0) {
    const list: BaseBird[] = getBirds()
      .map((bird) => ({
        id: bird.id_oiseau,
        name: bird.nom_oiseau,
        colors: bird.couleurs_oiseau,
        search: normalizeText(bird.nom_oiseau + ' ' + bird.id_oiseau + ' ' + bird.label_oiseau),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    baseCache = { list, byId: new Map(list.map((bird) => [bird.id, bird])) };
  }
  return baseCache;
}

function load() {
  const base = getBase();
  const observations = getObservations();

  // Pour chaque espèce : combien de fois vue, et quand la première fois.
  const stats = new Map<string, { count: number; first: string }>();
  for (const obs of observations) {
    const current = stats.get(obs.id_oiseau);
    if (!current) {
      stats.set(obs.id_oiseau, { count: 1, first: obs.date_observation });
    } else {
      current.count += 1;
      if (obs.date_observation < current.first) current.first = obs.date_observation;
    }
  }

  // Les espèces vues d'abord (les plus observées en premier), puis les autres par ordre alphabétique.
  const seen: CarnetSpecies[] = [];
  const todo: CarnetSpecies[] = [];
  for (const bird of base.list) {
    const stat = stats.get(bird.id);
    const species: CarnetSpecies = {
      id: bird.id,
      name: bird.name,
      colors: bird.colors,
      discovered: !!stat,
      count: stat ? stat.count : 0,
      firstSeen: stat?.first,
      search: bird.search,
    };
    (stat ? seen : todo).push(species);
  }
  seen.sort((a, b) => b.count - a.count);

  const recent: RecentObservation[] = [...observations]
    .sort((a, b) => b.date_observation.localeCompare(a.date_observation))
    .slice(0, 5)
    .map((obs) => {
      const bird = base.byId.get(obs.id_oiseau);
      return {
        id: obs.id_observation,
        name: bird?.name ?? obs.id_oiseau,
        colors: bird?.colors ?? null,
        when: formatWhen(obs.date_observation),
      };
    });

  const firstDate = observations.map((o) => o.date_observation).sort()[0];

  return {
    firstName: getProfile().nom_user.split(' ')[0],
    species: seen.concat(todo),
    seenCount: seen.length,
    since: firstDate
      ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
          new Date(firstDate),
        )
      : null,
    recent,
  };
}

// Relit les données chaque fois que l'écran revient au premier plan
// (par exemple après avoir ajouté une observation).
export function useCarnetData() {
  const [data, setData] = useState(load);
  const firstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      // Au premier affichage, les données viennent d'être calculées : inutile de recommencer.
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      setData(load());
    }, []),
  );

  return data;
}

export function formatDayFR(iso?: string): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(iso),
  );
}