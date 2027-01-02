import Ionicons from "@expo/vector-icons/Ionicons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { normalizeText } from "@/hooks/use-carnet-data";
import { saveCorrection } from "@/lib/corrections";
import { findBirdByLabel, getBirds } from "@/lib/data/catalog";
import { addObservation, changeObservationBird, getObservations } from "@/lib/data/user-data";
import { savePhoto } from "@/lib/photos";

// Au-dessus de ce score, l'observation est enregistrée toute seule.
const AUTO_SAVE_SCORE = 0.6;

// Mode direct : une analyse toutes les ~2 secondes, l'observation est enregistrée toute seule.
const SAME_BIRD_COOLDOWN = 30 * 1000; // on ne réenregistre pas la même espèce avant 30 s
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// async pour éviter un crash en période de test !
async function getModel() {
  return await import("@/lib/birdModel");
}
type Result = { species: string; score: number };

function findBird(species: string) {
  try {
    return findBirdByLabel(species);
  } catch {
    return undefined;
  }
}

// Position du téléphone (la dernière connue si elle a moins de 2 minutes, sinon une nouvelle).
// Sans autorisation ou sans signal : pas de position, l'observation est enregistrée quand même.
async function currentPosition() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return undefined;
    const last = await Location.getLastKnownPositionAsync({ maxAge: 120000 });
    const pos =
      last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch {
    return undefined;
  }
}

// Enregistre l'observation (avec sa position) puis range sa photo (réduite) pour la revoir dans le Carnet.
// Renvoie l'identifiant de l'observation créée.
async function record(birdId: string, score: number | null, photoUri: string) {
  const position = await currentPosition();
  const before = new Set(getObservations().map((o) => o.id_observation));
  addObservation(birdId, score, position);
  const created = getObservations().find((o) => !before.has(o.id_observation));
  if (created) await savePhoto(created.id_observation, photoUri).catch((e) => console.warn("Photo :", e));
  return created?.id_observation;
}

// Distance entre deux doigts (pour le zoom en pinçant).
function fingers(e: GestureResponderEvent) {
  const [a, b] = e.nativeEvent.touches;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

const MAX_CHOICES = 80; // on n'affiche pas les 700 espèces d'un coup

function displayName(species: string): string {
  return findBird(species)?.nom_oiseau ?? species;
}

export default function IdentifierScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  // Correction de l'espèce (hors mode direct)
  const saving = useRef<Promise<string | undefined> | null>(null); // l'enregistrement en cours de la photo
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");
  const [correctedTo, setCorrectedTo] = useState<string | null>(null);

  // Zoom de la caméra : on pince avec deux doigts (0 = pas de zoom, 1 = maximum)
  const [zoom, setZoom] = useState(0);
  const pinch = useRef<{ start: number; zoom: number } | null>(null);

  function onPinchMove(e: GestureResponderEvent) {
    if (e.nativeEvent.touches.length !== 2) return;
    if (!pinch.current) {
      pinch.current = { start: fingers(e), zoom };
      return;
    }
    const ratio = fingers(e) / pinch.current.start;
    setZoom(Math.min(1, Math.max(0, pinch.current.zoom + (ratio - 1) * 0.5)));
  }

  // Mode direct
  const [live, setLive] = useState(false);
  const [liveText, setLiveText] = useState("");
  const lastSeen = useRef<string | null>(null); // espèce vue sur l'image précédente
  const savedAt = useRef<Record<string, number>>({}); // dernière sauvegarde de chaque espèce

  useEffect(() => {
    getModel()
      .then((m) => m.loadModel())
      .catch((e) => console.warn("Modèle indisponible :", e));
  }, []);

  async function analyse(uri: string) {
    setLive(false);
    setPhotoUri(uri);
    setLoading(true);
    try {
      const m = await getModel();
      const found: Result[] = await m.identify(uri);
      setResults(found);

      // Score suffisant et espèce connue du catalogue : on enregistre directement.
      const top = found[0];
      const topBird = top ? findBird(top.species) : undefined;
      if (top && topBird && top.score >= AUTO_SAVE_SCORE) {
        setSaved(true);
        saving.current = record(topBird.id_oiseau, top.score, uri);
      }
    } catch (e) {
      console.warn(e);
      setResults([
        { species: "TEST (IA indisponible dans Expo Go le temps du dev interface)", score: 0.99 },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function takePhoto() {
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.8 });
    if (photo) await analyse(photo.uri);
  }

  async function pickFromGallery() {
    const pick = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (!pick.canceled) await analyse(pick.assets[0].uri);
  }

  // Une étape du mode direct : photo, identification, sauvegarde si l'oiseau est sûr et stable.
  async function liveStep() {
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.5 });
      if (!photo) return;
      const m = await getModel();
      const found: Result[] = await m.identify(photo.uri);
      const top = found[0];
      const bird = top ? findBird(top.species) : undefined;

      if (!top || !bird) {
        lastSeen.current = null;
        setLiveText("Aucun oiseau reconnu");
        return;
      }
      const percent = (top.score * 100).toFixed(0) + " %";
      setLiveText(displayName(top.species) + " : " + percent);

      if (top.score < AUTO_SAVE_SCORE) {
        lastSeen.current = null;
        return;
      }
      // Même espèce sur deux images de suite, et pas déjà enregistrée récemment.
      const id = bird.id_oiseau;
      const recentlySaved = Date.now() - (savedAt.current[id] ?? 0) < SAME_BIRD_COOLDOWN;
      if (lastSeen.current === id && !recentlySaved) {
        savedAt.current[id] = Date.now();
        await record(id, top.score, photo.uri);
        setLiveText("✓ " + displayName(top.species) + " ajouté au carnet");
      }
      lastSeen.current = id;
    } catch (e) {
      console.warn("Mode direct :", e);
    }
  }

  // Tant que le mode direct est actif (et qu'on est sur la caméra), on répète liveStep.
  useEffect(() => {
    if (!live || photoUri) return;
    let stop = false;
    (async () => {
      while (!stop) {
        await liveStep();
        await pause(500);
      }
    })();
    return () => {
      stop = true;
      lastSeen.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, photoUri]);

  function toggleLive() {
    setLiveText(live ? "" : "Recherche d'un oiseau…");
    setLive(!live);
  }

  function reset() {
    setPhotoUri(null);
    setResults([]);
    setSaved(false);
    setCorrectedTo(null);
    saving.current = null;
  }

  function save(birdId: string, score: number) {
    if (photoUri) saving.current = record(birdId, score, photoUri);
    setSaved(true);
    Alert.alert("Ajouté", "L'observation est dans votre carnet.");
  }

  // L'utilisateur indique la bonne espèce : on corrige l'observation (ou on la crée) et on envoie la photo pour l'IA.
  async function correct(bird: { id_oiseau: string; nom_oiseau: string }) {
    setPicking(false);
    setQuery("");
    if (!photoUri) return;
    const best = results[0];
    const predicted = best ? findBird(best.species) : undefined;

    const existing = await saving.current; // l'enregistrement automatique est peut-être encore en cours
    if (existing) changeObservationBird(existing, bird.id_oiseau);
    else saving.current = record(bird.id_oiseau, null, photoUri);

    saveCorrection(photoUri, bird.id_oiseau, predicted?.id_oiseau ?? null, best?.score ?? null).catch((e) =>
      console.warn("Correction :", e),
    );
    setSaved(true);
    setCorrectedTo(bird.nom_oiseau);
  }

  function confirmChoice(bird: { id_oiseau: string; nom_oiseau: string }) {
    Alert.alert(bird.nom_oiseau, "C'est bien cette espèce ? La photo et votre choix seront envoyés pour améliorer la reconnaissance.", [
      { text: "Annuler", style: "cancel" },
      { text: "Confirmer", onPress: () => void correct(bird) },
    ]);
  }

  const q = normalizeText(query.trim());
  const choices = picking
    ? getBirds()
        .filter((b) => q === "" || normalizeText(b.nom_oiseau).includes(q) || normalizeText(b.id_oiseau).includes(q))
        .slice(0, MAX_CHOICES)
    : [];

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.text}>L'accès à la caméra est nécessaire.</Text>
        <Pressable style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Autoriser la caméra</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // Écran résultat
  if (photoUri) {
    const best = results[0];
    const bestBird = best ? findBird(best.species) : undefined;
    return (
      <SafeAreaView style={styles.result}>
        {/* La croix permet de reprendre une photo à tout moment, sans rien décider */}
        <View style={styles.previewBox}>
          <Image source={{ uri: photoUri }} style={styles.preview} />
          <Pressable onPress={reset} hitSlop={12} style={styles.closePhoto}>
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>
        </View>
        {loading && <ActivityIndicator size="large" />}
        {!loading && best && (
          <View style={styles.card}>
            {best.score < 0.5 && (
              <Text style={styles.warning}>
                Je ne suis pas sûr. Essayez une photo plus nette ou plus proche.
              </Text>
            )}
            {results.map((r) => (
              <Text key={r.species} style={styles.line}>
                {displayName(r.species)} : {(r.score * 100).toFixed(0)} %
              </Text>
            ))}
          </View>
        )}
        {!loading && saved && (
          <Text style={styles.line}>
            {correctedTo ? "✓ Corrigé : " + correctedTo + ". Merci !" : "✓ Ajouté à votre carnet"}
          </Text>
        )}
        {!loading && !saved && best && bestBird && (
          <Pressable
            style={styles.btn}
            onPress={() => save(bestBird.id_oiseau, best.score)}
          >
            <Text style={styles.btnText}>Ajouter à mon carnet</Text>
          </Pressable>
        )}
        {!loading && !correctedTo && (
          <Pressable style={styles.btnLight} onPress={() => setPicking(true)}>
            <Text style={styles.btnLightText}>Ce n'est pas la bonne espèce</Text>
          </Pressable>
        )}

        {/* Choix de la bonne espèce */}
        <Modal visible={picking} animationType="slide" onRequestClose={() => setPicking(false)}>
          <SafeAreaView style={styles.pickScreen}>
            <View style={styles.pickHeader}>
              <Text style={styles.pickTitle}>Quelle est la bonne espèce ?</Text>
              <Pressable onPress={() => setPicking(false)} hitSlop={12}>
                <Ionicons name="close" size={28} color="#000" />
              </Pressable>
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Rechercher un oiseau"
              placeholderTextColor="#888"
              autoCorrect={false}
              autoCapitalize="none"
              style={styles.pickSearch}
            />
            <FlatList
              data={choices}
              keyExtractor={(b) => b.id_oiseau}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={styles.text}>Aucun oiseau ne correspond.</Text>}
              renderItem={({ item }) => (
                <Pressable style={styles.pickRow} onPress={() => confirmChoice(item)}>
                  <Text style={styles.pickName}>{item.nom_oiseau}</Text>
                  <Text style={styles.pickLatin}>{item.id_oiseau}</Text>
                </Pressable>
              )}
            />
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    );
  }

  // Écran caméra
  return (
    <View style={styles.flex}>
      <CameraView ref={cameraRef} style={styles.flex} facing="back" zoom={zoom} />
      {/* Zone qui écoute le pincement (derrière les boutons) */}
      <View
        style={StyleSheet.absoluteFill}
        onTouchMove={onPinchMove}
        onTouchEnd={() => { pinch.current = null; }}
        onTouchCancel={() => { pinch.current = null; }}
      />
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.frame} />
        <Text style={styles.hint}>
          {live ? "Mode direct : pointez l'oiseau" : "Placez l'oiseau dans le cadre"}
          {zoom > 0.02 ? "  ·  zoom " + (1 + zoom * 7).toFixed(1) + "×" : ""}
        </Text>
      </View>

      {/* Bouton du mode direct */}
      <SafeAreaView style={styles.liveTop} edges={["top"]} pointerEvents="box-none">
        <Pressable
          onPress={toggleLive}
          style={[styles.livePill, live && styles.livePillOn]}
        >
          <Ionicons name={live ? "stop-circle" : "radio-outline"} size={18} color="#fff" />
          <Text style={styles.btnText}>{live ? "Arrêter" : "Mode direct"}</Text>
        </Pressable>
      </SafeAreaView>

      {/* Résultat en direct */}
      {live && liveText !== "" && (
        <View style={styles.liveBox} pointerEvents="none">
          <Text style={styles.liveText}>{liveText}</Text>
        </View>
      )}
      <SafeAreaView style={styles.controls} edges={["bottom"]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={30} color="#fff" />
        </Pressable>
        <Pressable onPress={takePhoto} style={styles.shutter} />
        <Pressable onPress={pickFromGallery} hitSlop={12}>
          <Ionicons name="images-outline" size={30} color="#fff" />
        </Pressable>
      </SafeAreaView>
    </View>
  );
}


const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#000" },
   center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: "#fff",
  },
  warning: { fontWeight: "600", marginBottom: 6, color: "#000" },
  line: { fontSize: 17, color: "#000" },
  text: { fontSize: 16, color: "#000" },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {
    width: "88%",
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: "#fff",
    borderRadius: 24,
  },
  hint: { color: "#fff", marginTop: 16, fontSize: 14 },
  controls: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingBottom: 16,
  },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#fff",
    borderWidth: 4,
    borderColor: "#ccc",
  },
  liveTop: { position: "absolute", top: 0, right: 0, padding: 12 },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  livePillOn: { backgroundColor: "#c62828" },
  liveBox: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 130,
    backgroundColor: "rgba(0,0,0,0.65)",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
  },
  liveText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  result: { flex: 1, padding: 20, gap: 16, backgroundColor: "#fff" },
  previewBox: { flex: 1, minHeight: 120 }, // la photo prend la place qui reste : rien ne dépasse de l'écran
  closePhoto: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  preview: { width: "100%", height: "100%", borderRadius: 20 },
  card: {
    padding: 16,
    borderRadius: 16,
    gap: 6,
    backgroundColor: "rgba(128,128,128,0.15)",
  },
  
  btn: {
    backgroundColor: "#2e7d32",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  btnLight: {
    borderWidth: 1.5,
    borderColor: "#2e7d32",
    padding: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  btnLightText: { color: "#2e7d32", fontWeight: "700", fontSize: 15 },
  pickScreen: { flex: 1, padding: 20, gap: 12, backgroundColor: "#fff" },
  pickHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pickTitle: { fontSize: 20, fontWeight: "800", color: "#000" },
  pickSearch: {
    backgroundColor: "rgba(128,128,128,0.15)",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 16,
    color: "#000",
  },
  pickRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "rgba(128,128,128,0.2)" },
  pickName: { fontSize: 16, fontWeight: "700", color: "#000" },
  pickLatin: { fontSize: 13, fontStyle: "italic", color: "#666" },
});