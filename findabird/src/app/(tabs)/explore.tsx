import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BottomTabInset } from "@/constants/theme";
import { useColors } from "@/hooks/use-color-scheme";

/* ---------------- Données de test (bientôt Supabase) ---------------- */
type Habitat = "garden" | "forest" | "wetland";
type Filter = "all" | Habitat;
type Species = {
  id: string;
  name: string;
  latin: string;
  habitats: Habitat[];
  image: any;
  discovered: boolean;
  firstSeen?: string;
  count?: number;
  likelihood?: string;
};

const SEEN = 48; // espèces déjà observées
const GOAL = 60; // objectif de la saison
const PROBABLE = 4; // espèces « très probables » autour de chez soi
const START_DATE = "2 mars 2026";
const SEGMENTS = 10;

const HABITAT_LABEL: Record<Habitat, string> = {
  garden: "Jardin",
  forest: "Forêt",
  wetland: "Zones humides",
};
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Toutes" },
  { key: "garden", label: "Jardin" },
  { key: "forest", label: "Forêt" },
  { key: "wetland", label: "Zones humides" },
];

const SPECIES: Species[] = [
  {
    id: "1",
    name: "Mésange bleue",
    latin: "Cyanistes caeruleus",
    habitats: ["garden", "forest"],
    image: require("@/assets/images/birds/mesange-bleue.png"),
    discovered: true,
    firstSeen: "2 mars 2026",
    count: 14,
  },
  {
    id: "2",
    name: "Rouge-gorge",
    latin: "Erithacus rubecula",
    habitats: ["garden", "forest"],
    image: require("@/assets/images/birds/rouge-gorge-familier.png"),
    discovered: true,
    firstSeen: "9 mars 2026",
    count: 9,
  },
  {
    id: "3",
    name: "Merle noir",
    latin: "Turdus merula",
    habitats: ["garden", "forest"],
    image: require("@/assets/images/birds/merle-noir.png"),
    discovered: true,
    firstSeen: "2 mars 2026",
    count: 21,
  },
  {
    id: "4",
    name: "Chardonneret",
    latin: "Carduelis carduelis",
    habitats: ["garden"],
    image: require("@/assets/images/birds/chardonneret-elegant.png"),
    discovered: true,
    firstSeen: "21 mars 2026",
    count: 4,
  },
  // Remplace l'image de la sittelle quand tu l'auras
  {
    id: "5",
    name: "Sittelle",
    latin: "Sitta europaea",
    habitats: ["forest"],
    image: require("@/assets/images/birds/mesange-azuree.png"),
    discovered: true,
    firstSeen: "4 avril 2026",
    count: 3,
  },
  {
    id: "6",
    name: "Pinson",
    latin: "Fringilla coelebs",
    habitats: ["garden", "forest"],
    image: require("@/assets/images/birds/pinson-des-arbres.png"),
    discovered: true,
    firstSeen: "12 avril 2026",
    count: 7,
  },
  {
    id: "7",
    name: "Martin-pêcheur d’Europe",
    latin: "Alcedo atthis",
    habitats: ["wetland"],
    image: require("@/assets/images/birds/martin-pecheur-deurope.png"),
    discovered: false,
    likelihood: "moyenne",
  },
  {
    id: "8",
    name: "Loriot d’Europe",
    latin: "Oriolus oriolus",
    habitats: ["forest", "wetland"],
    image: require("@/assets/images/birds/loriot-deurope.png"),
    discovered: false,
    likelihood: "élevée",
  },
  {
    id: "9",
    name: "Moineau domestique",
    latin: "Passer domesticus",
    habitats: ["garden"],
    image: require("@/assets/images/birds/moineau-domestique.png"),
    discovered: false,
    likelihood: "élevée",
  },
];

const COLS = 3;
const GAP = 10;
const BLUE = "#4455CC";

/* ---------------- La page ---------------- */
export default function CarnetScreen() {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<Species | null>(null);

  const cardW = Math.floor((width - 40 - GAP * (COLS - 1)) / COLS);
  const data = useMemo(
    () =>
      SPECIES.filter((s) => filter === "all" || s.habitats.includes(filter)),
    [filter],
  );
  const filled = Math.round((SEEN / GOAL) * SEGMENTS);

  const header = (
    <View style={styles.headerWrap}>
      <Text style={[styles.title, { color: colors.text }]}>Mon carnet</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {SEEN} espèces depuis le {START_DATE}
      </Text>

      {/* Objectif de la saison */}
      <View style={[styles.goalCard, { backgroundColor: colors.surface }]}>
        <View style={styles.goalTop}>
          <Text style={[styles.goalTitle, { color: colors.text }]}>
            Objectif de la saison
          </Text>
          <Text style={styles.goalCount}>
            {SEEN} / {GOAL}
          </Text>
        </View>
        <View style={styles.segments}>
          {Array.from({ length: SEGMENTS }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.segment,
                { backgroundColor: i < filled ? BLUE : colors.background },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.goalText, { color: colors.textSecondary }]}>
          Il vous manque {GOAL - SEEN} espèces, dont {PROBABLE} très probables
          autour de chez vous.
        </Text>
      </View>

      {/* Filtres */}
      <View style={styles.chips}>
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[
                styles.chip,
                { backgroundColor: active ? colors.text : colors.surface },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? colors.background : colors.text },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <FlatList
        data={data}
        keyExtractor={(s) => s.id}
        numColumns={COLS}
        ListHeaderComponent={header}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: BottomTabInset + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Text
            style={{
              color: colors.textSecondary,
              textAlign: "center",
              marginTop: 24,
            }}
          >
            Aucune espèce dans cette catégorie.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setSelected(item)}
            style={({ pressed }) => [
              styles.card,
              { width: cardW },
              item.discovered
                ? {
                    backgroundColor: colors.surface,
                    borderColor: "transparent",
                  }
                : {
                    backgroundColor: "rgba(120,130,160,0.08)",
                    borderColor: "rgba(120,130,160,0.35)",
                    borderStyle: "dashed",
                  },
              pressed && { opacity: 0.7 },
            ]}
          >
            <View
              style={[
                styles.tile,
                {
                  backgroundColor: item.discovered
                    ? colors.background
                    : "transparent",
                },
              ]}
            >
              <Image
                source={item.image}
                style={[
                  styles.img,
                  !item.discovered && { tintColor: "#C5CBDA" },
                ]}
              />
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.name,
                {
                  color: item.discovered ? colors.text : "#9AA1B5",
                  fontSize: item.discovered ? 13 : 12,
                },
              ]}
            >
              {item.discovered ? item.name : "À découvrir"}
            </Text>
          </Pressable>
        )}
      />

      {/* Fiche d'une espèce */}
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSelected(null)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.surface }]}
            onPress={() => {}}
          >
            {selected && (
              <>
                <Pressable
                  onPress={() => setSelected(null)}
                  hitSlop={12}
                  style={styles.close}
                >
                  <Ionicons name="close" size={26} color={colors.text} />
                </Pressable>

                <View
                  style={[
                    styles.bigTile,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Image
                    source={selected.image}
                    style={[
                      styles.bigImg,
                      !selected.discovered && { tintColor: "#C5CBDA" },
                    ]}
                  />
                </View>

                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  {selected.discovered ? selected.name : "Espèce à découvrir"}
                </Text>
                {selected.discovered && (
                  <Text style={[styles.latin, { color: colors.textSecondary }]}>
                    {selected.latin}
                  </Text>
                )}

                <View style={styles.habitats}>
                  {selected.habitats.map((h) => (
                    <View
                      key={h}
                      style={[
                        styles.habitat,
                        { backgroundColor: colors.background },
                      ]}
                    >
                      <Text
                        style={[styles.habitatText, { color: colors.text }]}
                      >
                        {HABITAT_LABEL[h]}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={styles.infos}>
                  {selected.discovered ? (
                    <>
                      <InfoRow
                        label="Première observation"
                        value={selected.firstSeen ?? "—"}
                      />
                      <InfoRow
                        label="Observations"
                        value={String(selected.count ?? 0)}
                      />
                    </>
                  ) : (
                    <>
                      <InfoRow
                        label="Probabilité autour de chez vous"
                        value={selected.likelihood ?? "—"}
                      />
                      <InfoRow label="Statut" value="Pas encore observée" />
                    </>
                  )}
                </View>

                {selected.discovered ? (
                  <Pressable
                    style={styles.primary}
                    onPress={() => {
                      setSelected(null);
                      router.push("/carte");
                    }}
                  >
                    <Ionicons name="map-outline" size={20} color="#fff" />
                    <Text style={styles.primaryText}>Voir sur la carte</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    style={styles.primary}
                    onPress={() => {
                      setSelected(null);
                      router.push("/identifier");
                    }}
                  >
                    <Ionicons name="camera-outline" size={20} color="#fff" />
                    <Text style={styles.primaryText}>Identifier un oiseau</Text>
                  </Pressable>
                )}
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );

  function InfoRow({ label, value }: { label: string; value: string }) {
    return (
      <View style={styles.infoRow}>
        <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
          {label}
        </Text>
        <Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 20, gap: GAP },

  headerWrap: { gap: 14, paddingTop: 8, paddingBottom: 6 },
  title: { fontSize: 32, fontWeight: "800" },
  subtitle: { fontSize: 14, marginTop: -8 },

  goalCard: { borderRadius: 22, padding: 18, gap: 12 },
  goalTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  goalTitle: { fontSize: 15, fontWeight: "800" },
  goalCount: { fontSize: 15, fontWeight: "800", color: BLUE },
  segments: { flexDirection: "row", gap: 5 },
  segment: { flex: 1, height: 9, borderRadius: 5 },
  goalText: { fontSize: 13, lineHeight: 18 },

  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 },
  chipText: { fontSize: 13, fontWeight: "700" },

  card: { borderRadius: 20, padding: 10, borderWidth: 1.5 },
  tile: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  img: { width: "82%", height: "82%", resizeMode: "contain" },
  name: { fontWeight: "800", marginTop: 8 },

  backdrop: {
    flex: 1,
    backgroundColor: "rgba(10,15,40,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 32,
    alignItems: "center",
    gap: 10,
  },
  close: { alignSelf: "flex-end" },
  bigTile: {
    width: 130,
    height: 130,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  bigImg: { width: 104, height: 104, resizeMode: "contain" },
  sheetTitle: {
    fontSize: 22,
    fontWeight: "800",
    marginTop: 4,
    textAlign: "center",
  },
  latin: { fontSize: 14, fontStyle: "italic", marginTop: -6 },
  habitats: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  habitat: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  habitatText: { fontSize: 12, fontWeight: "700" },
  infos: { alignSelf: "stretch", gap: 8, marginTop: 6 },
  infoRow: { flexDirection: "row", justifyContent: "space-between" },
  infoLabel: { fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: "700" },
  primary: {
    alignSelf: "stretch",
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLUE,
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 8,
  },
  primaryText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
