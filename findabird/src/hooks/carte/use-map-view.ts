import { useMemo, useState } from 'react';

import { NEAR_M, type Filter } from '@/constants/carte';
import type { Obs } from '@/lib/data/map-observations';
import { distanceM } from '@/lib/utils/geo';
import { ago } from '@/lib/utils/format-date';

// Une ligne de la liste du bas.
export type Row = { key: string; species: string; emoji: string; meta: string; distance: number; targetId: string };

type Point = { lat: number; lng: number };

// Ce que l'utilisateur voit : filtre, recherche, repère touché, et les données qui en découlent
// (points envoyés à la carte, lignes de la liste).
export function useMapView(all: Obs[], byId: Map<string, Obs>, origin: Point) {
  const [filter, setFilter] = useState<Filter>('mine');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placeIds, setPlaceIds] = useState<string[]>([]); // oiseaux vus au même endroit que le point touché

  // Observations visibles (filtre + recherche)
  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      all.filter((o) => {
        if (filter === 'mine' && !o.mine) return false;
        if (filter === 'community' && o.mine) return false;
        if (filter === 'week' && o.daysAgo > 7) return false;
        if (filter === 'near' && distanceM(origin.lat, origin.lng, o.lat, o.lng) > NEAR_M) return false;
        return (o.species + ' ' + (o.who ?? '')).toLowerCase().includes(q);
      }),
    [all, filter, q, origin],
  );

  // Envoi à la carte
  const payload = useMemo(
    () =>
      visible.map((o) => ({
        id: o.id, lat: o.lat, lng: o.lng,
        emoji: o.emoji, name: o.species, zone: o.mine ? 0 : (o.zone ?? 100),
        sensitive: false, sel: o.id === selectedId,
      })),
    [visible, selectedId],
  );

  // Liste du bas : soit les oiseaux vus à l'endroit touché sur la carte,
  // soit une ligne par espèce observée cette semaine, de la plus proche à la plus lointaine.
  const rows = useMemo<Row[]>(() => {
    if (placeIds.length > 0) {
      return placeIds
        .map((id) => byId.get(id))
        .filter((o): o is Obs => !!o)
        .map((o) => ({
          key: o.id, species: o.species, emoji: o.emoji, targetId: o.id,
          meta: (o.mine ? 'Moi' : o.who ?? 'Un membre') + ' · ' + ago(o.daysAgo),
          distance: distanceM(origin.lat, origin.lng, o.lat, o.lng),
        }));
    }
    const map = new Map<string, Row & { count: number }>();
    visible.filter((o) => o.daysAgo <= 7).forEach((o) => {
      const d = distanceM(origin.lat, origin.lng, o.lat, o.lng);
      const r = map.get(o.species);
      if (!r) map.set(o.species, { key: o.species, species: o.species, emoji: o.emoji, count: 1, distance: d, targetId: o.id, meta: '' });
      else { r.count++; if (d < r.distance) { r.distance = d; r.targetId = o.id; } }
    });
    return [...map.values()]
      .map((r) => ({ ...r, meta: `${r.count} observation${r.count > 1 ? 's' : ''} cette semaine` }))
      .sort((a, b) => a.distance - b.distance);
  }, [visible, origin, placeIds, byId]);

  const selectedSpecies = selectedId ? byId.get(selectedId)?.species : null;

  return {
    filter, query, setQuery, selectedId, setSelectedId, placeIds,
    payload, rows, selectedSpecies,
    chooseFilter: (f: Filter) => { setFilter(f); setPlaceIds([]); },
    selectPlace: (id: string, ids: string[]) => { setSelectedId(id); setPlaceIds(ids); },
    clearPlace: () => { setPlaceIds([]); setSelectedId(null); },
  };
}
