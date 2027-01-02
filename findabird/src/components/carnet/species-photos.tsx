import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getObservations } from '@/lib/data/user-data';
import { getLocalPhotoUri, getPhotoUri } from '@/lib/data/photos';

type Item = { id: string; uri: string };

// Les photos prises pour une espèce (la plus récente d'abord), affichées directement dans la fiche :
// une grande photo, et des miniatures pour changer. Aucune nouvelle fenêtre.
export function SpeciesPhotos({ speciesId, textColor }: { speciesId: string; textColor: string }) {
  const observations = useMemo(
    () =>
      getObservations()
        .filter((o) => o.id_oiseau === speciesId)
        .sort((a, b) => b.date_observation.localeCompare(a.date_observation))
        .slice(0, 12),
    [speciesId],
  );

  // Les photos déjà sur le téléphone s'affichent tout de suite, avec la fiche.
  const [items, setItems] = useState<Item[]>(() =>
    observations.flatMap((o) => {
      const uri = getLocalPhotoUri(o.id_observation);
      return uri ? [{ id: o.id_observation, uri }] : [];
    }),
  );
  const [index, setIndex] = useState(0);

  // Les autres (nouveau téléphone) sont cherchées sur Supabase, sans bloquer l'affichage.
  useEffect(() => {
    let cancelled = false;
    const missing = observations.filter((o) => !items.some((i) => i.id === o.id_observation));
    if (missing.length === 0) return;
    Promise.all(
      missing.map(async (o) => ({ id: o.id_observation, uri: await getPhotoUri(o.id_observation) })),
    ).then((list) => {
      const found = list.filter((x): x is Item => !!x.uri);
      if (!cancelled && found.length > 0) setItems((old) => [...old, ...found]);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [observations]);

  if (items.length === 0) return null;
  const current = items[Math.min(index, items.length - 1)];

  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: textColor }]}>Mes photos</Text>
      <Image source={{ uri: current.uri }} style={styles.main} resizeMode="cover" />
      {items.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbs}>
          {items.map((item, i) => (
            <Pressable key={item.id} onPress={() => setIndex(i)}>
              <Image
                source={{ uri: item.uri }}
                style={[styles.thumb, i === index && styles.thumbActive]}
              />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', marginTop: 8 },
  title: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  main: { width: '100%', height: 190, borderRadius: 16, backgroundColor: '#ddd' },
  thumbs: { marginTop: 8 },
  thumb: { width: 56, height: 56, borderRadius: 10, marginRight: 8, backgroundColor: '#ddd', opacity: 0.6 },
  thumbActive: { opacity: 1, borderWidth: 2, borderColor: '#4455CC' },
});