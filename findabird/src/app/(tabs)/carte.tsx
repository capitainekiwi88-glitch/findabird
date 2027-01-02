import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { CarteEnDeveloppement } from '@/components/carte/carte-en-developpement';
import { FilterBar } from '@/components/carte/filter-bar';
import { LocateButton } from '@/components/carte/locate-button';
import { PlacesSheet } from '@/components/carte/places-sheet';
import { DEFAULT_CENTER, MAP_HTML } from '@/constants/map';
import { useBottomSheet } from '@/hooks/carte/use-bottom-sheet';
import { useMapObservations } from '@/hooks/carte/use-map-observations';
import { useMapView, type Row } from '@/hooks/carte/use-map-view';
import { useUserPosition } from '@/hooks/carte/use-user-position';
import { useColors } from '@/hooks/use-color-scheme';

const CARTE_DISPONIBLE = true;

export default function CarteScreen() {
  return CARTE_DISPONIBLE ? <CarteMapScreen /> : <CarteEnDeveloppement />;
}

// La page : la carte (WebView) + la barre du haut + le panneau du bas.
function CarteMapScreen() {
  const colors = useColors();
  const { height } = useWindowDimensions();
  const webRef = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  const { all, byId } = useMapObservations();
  const user = useUserPosition();
  const view = useMapView(all, byId, user ?? DEFAULT_CENTER);
  const sheet = useBottomSheet(height);

  const run = useCallback((js: string) => webRef.current?.injectJavaScript(js + ';true;'), []);

  // Envoi à la carte
  useEffect(() => { if (ready) run(`window.setData(${JSON.stringify(view.payload)})`); }, [ready, view.payload, run]);
  useEffect(() => { if (ready && user) run(`window.setUser(${user.lat},${user.lng})`); }, [ready, user, run]);

  function onMessage(e: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === 'select') {
        view.selectPlace(msg.id, Array.isArray(msg.ids) ? msg.ids : [msg.id]);
        if (sheet.snapIndex.current === 2) sheet.snapTo(1); // on remonte la liste pour la voir
      }
      if (msg.type === 'error') setMapError(true);
    } catch {}
  }

  function selectRow(r: Row) {
    const o = byId.get(r.targetId);
    if (!o) return;
    view.setSelectedId(o.id);
    run(`window.flyTo(${o.lat},${o.lng})`);
    if (sheet.snapIndex.current === 0) sheet.snapTo(1);
  }

  const showingPlace = view.placeIds.length > 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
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

      <FilterBar query={view.query} onQuery={view.setQuery} filter={view.filter} onFilter={view.chooseFilter} />
      <LocateButton sheet={sheet} screenHeight={height} onPress={() => run('window.recenter()')} />
      <PlacesSheet
        sheet={sheet}
        title={showingPlace ? `À cet endroit (${view.placeIds.length})` : 'À proximité cette semaine'}
        linkLabel={showingPlace ? 'Retour' : 'Liste'}
        onLink={showingPlace ? view.clearPlace : () => sheet.snapTo(0)}
        rows={view.rows}
        selectedSpecies={view.selectedSpecies}
        onSelectRow={selectRow}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  map: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  error: { position: 'absolute', top: 140, left: 20, right: 20, padding: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center' },
});
