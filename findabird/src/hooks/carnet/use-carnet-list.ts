import { useMemo, useState } from 'react';

import { PAGE, type Filter } from '@/constants/carnet';
import { normalizeText, type CarnetSpecies } from '@/hooks/use-carnet-data';

// Filtre + recherche + affichage par paquets de la liste des espèces du carnet.
export function useCarnetList(species: CarnetSpecies[]) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    return species.filter(
      (s) =>
        (filter === 'all' || (filter === 'seen' ? s.discovered : !s.discovered)) &&
        (q === '' || s.search.includes(q)),
    );
  }, [species, filter, query]);

  // On n'affiche qu'une partie de la liste, le reste vient en descendant.
  const data = useMemo(() => filtered.slice(0, visible), [filtered, visible]);

  return {
    filter, query, data,
    changeFilter: (f: Filter) => { setFilter(f); setVisible(PAGE); },
    changeQuery: (t: string) => { setQuery(t); setVisible(PAGE); },
    loadMore: () => setVisible((v) => (v < filtered.length ? v + PAGE : v)),
  };
}
