import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { loadCommunity, loadMine, type Obs } from '@/lib/data/map-observations';

// Les observations à afficher (les miennes + celles des autres), relues à chaque retour sur la page.
export function useMapObservations() {
  const [mineObs, setMineObs] = useState<Obs[]>([]);
  const [communityObs, setCommunityObs] = useState<Obs[]>([]);
  const all = useMemo(() => [...mineObs, ...communityObs], [mineObs, communityObs]);
  const byId = useMemo(() => new Map(all.map((o) => [o.id, o])), [all]);

  useFocusEffect(
    useCallback(() => {
      setMineObs(loadMine());
      void loadCommunity().then(setCommunityObs);
    }, []),
  );

  return { all, byId };
}
