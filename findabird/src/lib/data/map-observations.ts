import { getBirds } from '@/lib/data/catalog';
import { supabase } from '@/lib/data/supabase';
import { getObservations } from '@/lib/data/user-data';

// Une observation telle que la carte l'affiche (la mienne ou celle d'un autre).
export type Obs = {
  id: string; species: string; emoji: string;
  lat: number; lng: number;
  daysAgo: number; mine: boolean; who?: string; zone?: number; sensitive?: boolean;
};

const DAY = 24 * 60 * 60 * 1000;
const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY));
const birdNames = () => new Map(getBirds().map((b) => [b.id_oiseau, b.nom_oiseau]));

// Mes observations
export function loadMine(): Obs[] {
  const names = birdNames();
  const list: Obs[] = [];
  for (const o of getObservations()) {
    if (o.latitude_observation == null || o.longitude_observation == null) continue;
    list.push({
      id: o.id_observation,
      species: names.get(o.id_oiseau) ?? o.id_oiseau,
      emoji: '🐦',
      lat: o.latitude_observation,
      lng: o.longitude_observation,
      daysAgo: daysSince(o.date_observation),
      mine: true,
    });
  }
  return list;
}

type CommunityRow = {
  id_observation: string; id_oiseau: string; date_observation: string;
  latitude: number; longitude: number; rayon_m: number; nom_user: string;
};

// Celles des autres
export async function loadCommunity(): Promise<Obs[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('observations_communaute');
  if (error || !data) return [];
  const names = birdNames();
  return (data as CommunityRow[]).map((r) => ({
    id: r.id_observation,
    species: names.get(r.id_oiseau) ?? r.id_oiseau,
    emoji: '🐦',
    lat: r.latitude,
    lng: r.longitude,
    daysAgo: daysSince(r.date_observation),
    mine: false,
    who: r.nom_user,
    zone: r.rayon_m,
  }));
}
