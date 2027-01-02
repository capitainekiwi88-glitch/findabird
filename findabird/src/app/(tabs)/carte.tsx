import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, FlatList, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { DEFAULT_CENTER, MAP_HTML } from '@/constants/map';
import { BottomTabInset } from '@/constants/theme';
import { useColors } from '@/hooks/use-color-scheme';
import { getBirds } from '@/lib/data/catalog';
import { getObservations } from '@/lib/data/user-data';
import { supabase } from '@/lib/supabase';

/* ---------------- Les observations affichées ---------------- */
type Filter = 'mine' | 'community' | 'week' | 'near';
type Obs = {
  id: string; species: string; emoji: string;
  lat: number; lng: number;
  daysAgo: number; mine: boolean; who?: string; zone?: number; sensitive?: boolean;
};

const DAY = 24 * 60 * 60 * 1000;
const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY));
const birdNames = () => new Map(getBirds().map((b) => [b.id_oiseau, b.nom_oiseau]));

// Mes observations : celles du téléphone qui ont une position.
function loadMine(): Obs[] {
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

// Celles des autres : Supabase ne renvoie que les observations partagées, avec position arrondie.
async function loadCommunity(): Promise<Obs[]> {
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

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'mine', label: 'Mes observations' },
  { key: 'community', label: 'Communauté' },
  { key: 'week', label: 'Cette semaine' },
  { key: 'near', label: 'À proximité' },
];
const NEAR_M = 5000; // « à proximité » = dans un rayon de 5 km

// Une ligne de la liste du bas.
type Row = { key: string; species: string; emoji: string; meta: string; distance: number; targetId: string };
const ago = (d: number) => (d === 0 ? "aujourd'hui" : d === 1 ? 'hier' : `il y a ${d} jours`);

/* ---------------- Utilitaires ---------------- */
function distanceM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000, rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
function formatDistance(m: number) {
  return m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

/* ---------------- La page ---------------- */
const CARTE_DISPONIBLE = true;

export default function CarteScreen() {
  return CARTE_DISPONIBLE ? <CarteMapScreen /> : <CarteEnDeveloppement />;
}

function CarteEnDeveloppement() {
  const colors = useColors();

  return (
    <SafeAreaView style={[styles.development, { backgroundColor: colors.background }]}>
      <Ionicons name="map-outline" size={56} color={colors.primary} />
      <Text style={[styles.developmentTitle, { color: colors.text }]}>Carte</Text>
      <Text style={[styles.developmentMessage, { color: colors.textSecondary }]}>
        Cette page est en développement.
      </Text>
    </SafeAreaView>
  );
}

function CarteMapScreen() {
  const colors = useColors();
  const { height } = useWindowDimensions();
  const webRef = useRef<WebView>(null);

  const [filter, setFilter] = useState<Filter>('mine');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placeIds, setPlaceIds] = useState<string[]>([]); // oiseaux vus au même endroit que le point touché
  const [user, setUser] = useState<{ lat: number; lng: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  const [mineObs, setMineObs] = useState<Obs[]>([]);
  const [communityObs, setCommunityObs] = useState<Obs[]>([]);
  const all = useMemo(() => [...mineObs, ...communityObs], [mineObs, communityObs]);
  const byId = useMemo(() => new Map(all.map((o) => [o.id, o])), [all]);

  // À chaque retour sur la page : on relit mes observations et on demande celles des autres.
  useFocusEffect(
    useCallback(() => {
      setMineObs(loadMine());
      void loadCommunity().then(setCommunityObs);
    }, []),
  );

  const run = useCallback((js: string) => webRef.current?.injectJavaScript(js + ';true;'), []);

  // Position de l'utilisateur
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const pos = await Location.getCurrentPositionAsync({});
        setUser({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      } catch {}
    })();
  }, []);

  const origin = user ?? DEFAULT_CENTER;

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
  useEffect(() => { if (ready) run(`window.setData(${JSON.stringify(payload)})`); }, [ready, payload, run]);
  useEffect(() => { if (ready && user) run(`window.setUser(${user.lat},${user.lng})`); }, [ready, user, run]);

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

  /* ----- Panneau du bas déplaçable (3 positions) ----- */
  const FULL = Math.round(height * 0.75);
  const snaps = useMemo(() => [0, FULL - Math.round(height * 0.38), FULL - 150], [FULL, height]);
  const y = useRef(new Animated.Value(snaps[1])).current;
  const yNow = useRef(snaps[1]);
  const startY = useRef(0);
  const snapIndex = useRef(1);
  const [fullOpen, setFullOpen] = useState(false);

  useEffect(() => {
    const id = y.addListener(({ value }) => { yNow.current = value; });
    return () => y.removeListener(id);
  }, [y]);

  const snapTo = useCallback((i: number) => {
    snapIndex.current = i;
    setFullOpen(i === 0);
    Animated.spring(y, { toValue: snaps[i], useNativeDriver: true, bounciness: 4 }).start();
  }, [y, snaps]);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { startY.current = yNow.current; },
    onPanResponderMove: (_, g) => {
      y.setValue(Math.min(snaps[2], Math.max(snaps[0], startY.current + g.dy)));
    },
    onPanResponderRelease: (_, g) => {
      const target = startY.current + g.dy + g.vy * 120;
      let best = 0;
      snaps.forEach((s, i) => { if (Math.abs(s - target) < Math.abs(snaps[best] - target)) best = i; });
      snapTo(best);
    },
  }), [snaps, snapTo, y]);

  /* ----- Actions ----- */
  function onMessage(e: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === 'select') {
        setSelectedId(msg.id);
        setPlaceIds(Array.isArray(msg.ids) ? msg.ids : [msg.id]);
        if (snapIndex.current === 2) snapTo(1); // on remonte la liste pour la voir
      }
      if (msg.type === 'error') setMapError(true);
    } catch {}
  }
  function selectRow(r: Row) {
    const o = byId.get(r.targetId);
    if (!o) return;
    setSelectedId(o.id);
    run(`window.flyTo(${o.lat},${o.lng})`);
    if (snapIndex.current === 0) snapTo(1);
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Carte */}
      <WebView<object>
        ref={webRef}
        source={{ html: MAP_HTML, baseUrl: 'https://findabird.app' }}
        originWhitelist={['*']}
        javaScriptEnabled
        onLoadEnd={() => setReady(true)}
        onMessage={onMessage}
        overScrollMode="never"
        style={styles.map}
      />
      {mapError && (
        <View style={styles.error}>
          <Text style={{ color: colors.text }}>Carte indisponible : vérifiez votre connexion.</Text>
        </View>
      )}

      {/* Recherche + filtres */}
      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <View style={[styles.search, { backgroundColor: colors.surface }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Rechercher une espèce"
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10}>
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </Pressable>
          ) : (
            <Ionicons name="filter-outline" size={22} color={colors.text} />
          )}
        </View>
        {/* Les filtres défilent de gauche à droite s'ils dépassent de l'écran */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}
          contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
          {FILTERS.map((f) => {
            const active = f.key === filter;
            return (
              <Pressable key={f.key} onPress={() => { setFilter(f.key); setPlaceIds([]); }}
                style={[styles.chip, { backgroundColor: active ? colors.text : colors.surface }]}>
                <Text style={[styles.chipText, { color: active ? colors.background : colors.text }]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>

      {/* Bouton « ma position » (suit le panneau) */}
      <Animated.View style={[styles.locateWrap, { top: height - FULL - 60, transform: [{ translateY: y }] }]}>
        <Pressable onPress={() => run('window.recenter()')} style={[styles.locate, { backgroundColor: colors.surface }]}>
          <Ionicons name="locate" size={22} color={colors.text} />
        </Pressable>
      </Animated.View>

      {/* Panneau du bas */}
      <Animated.View style={[styles.sheet, { height: FULL, backgroundColor: colors.surface, transform: [{ translateY: y }] }]}>
        <View {...pan.panHandlers} style={styles.dragZone}>
          <View style={styles.handle} />
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              {placeIds.length > 0 ? `À cet endroit (${placeIds.length})` : 'À proximité cette semaine'}
            </Text>
            {placeIds.length > 0 ? (
              <Pressable onPress={() => { setPlaceIds([]); setSelectedId(null); }} hitSlop={10}>
                <Text style={styles.sheetLink}>Retour</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => snapTo(0)} hitSlop={10}>
                <Text style={styles.sheetLink}>Liste</Text>
              </Pressable>
            )}
          </View>
        </View>

        <FlatList
          data={rows}
          keyExtractor={(r) => r.key}
          scrollEnabled={fullOpen}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: BottomTabInset + 24 }}
          ListEmptyComponent={<Text style={{ color: colors.textSecondary, paddingVertical: 12 }}>Aucune observation.</Text>}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => selectRow(item)}
              style={[
                styles.row,
                index > 0 && { borderTopWidth: 1, borderTopColor: colors.background },
                item.species === selectedSpecies && { backgroundColor: colors.background },
              ]}>
              <View style={[styles.thumb, { backgroundColor: colors.background }]}>
                <Text style={{ fontSize: 24 }}>{item.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowName, { color: colors.text }]}>{item.species}</Text>
                <Text style={[styles.rowMeta, { color: colors.textSecondary }]}>
                  {item.meta}
                </Text>
              </View>
              <Text style={[styles.rowDistance, { color: colors.textSecondary }]}>{formatDistance(item.distance)}</Text>
            </Pressable>
          )}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  development: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  developmentTitle: { fontSize: 24, fontWeight: '800' },
  developmentMessage: { fontSize: 16, textAlign: 'center' },
  screen: { flex: 1 },
  map: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  error: { position: 'absolute', top: 140, left: 20, right: 20, padding: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center' },

  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: 18, paddingHorizontal: 16,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },
  searchInput: { flex: 1, fontSize: 15 },
  chipsScroll: { marginHorizontal: -20 }, // la barre va jusqu'au bord de l'écran
  chips: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, elevation: 3 },
  chipText: { fontSize: 13, fontWeight: '700' },

  locateWrap: { position: 'absolute', right: 16 },
  locate: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', elevation: 5 },

  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    elevation: 12, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10,
  },
  dragZone: { paddingTop: 10, paddingHorizontal: 20, paddingBottom: 6 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#C9CCD4', marginBottom: 14 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { fontSize: 19, fontWeight: '800' },
  sheetLink: { color: '#4455CC', fontWeight: '700', fontSize: 14 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderRadius: 14 },
  thumb: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowName: { fontSize: 16, fontWeight: '800' },
  rowMeta: { fontSize: 13, marginTop: 2 },
  rowDistance: { fontSize: 14, fontWeight: '600' },
});