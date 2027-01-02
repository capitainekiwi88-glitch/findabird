import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BirdAvatar } from "@/components/bird-avatar";
import { SpeciesPhotos } from "@/components/species-photos";
import { BottomTabInset } from "@/constants/theme";
import { useColors } from "@/hooks/use-color-scheme";
import {
  formatDayFR,
  normalizeText,
  useCarnetData,
  type CarnetSpecies,
} from "@/hooks/use-carnet-data";

type Filter = "all" | "seen" | "todo";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Toutes" },
  { key: "seen", label: "Observées" },
  { key: "todo", label: "À découvrir" },
];

const COLS = 3;
const GAP = 10;
const PAGE = 24; // nombre de cartes affichées, puis 24 de plus quand on arrive en bas
const BLUE = "#4455CC";

/* ---------------- La page ---------------- */
export default function CarnetScreen() {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const { species, seenCount, since } = useCarnetData();
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<CarnetSpecies | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const [query, setQuery] = useState("");

  const cardW = Math.floor((width - 40 - GAP * (COLS - 1)) / COLS);
  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    return species.filter(
      (s) =>
        (filter === "all" || (filter === "seen" ? s.discovered : !s.discovered)) &&
        (q === "" || s.search.includes(q)),
    );
  }, [species, filter, query]);
  // On n'affiche qu'une partie de la liste, le reste vient en descendant.
  const data = useMemo(() => filtered.slice(0, visible), [filtered, visible]);

  const header = (
    <View style={styles.headerWrap}>
      <Text style={[styles.title, { color: colors.text }]}>Mon carnet</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {since
          ? `${seenCount} espèce${seenCount > 1 ? "s" : ""} depuis le ${since}`
          : "Aucune espèce observée pour l'instant"}
      </Text>

      {/* Recherche */}
      <View style={[styles.searchBox, { backgroundColor: colors.surface }]}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            setVisible(PAGE);
          }}
          placeholder="Rechercher un oiseau"
          placeholderTextColor={colors.textSecondary}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={[styles.searchInput, { color: colors.text }]}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery("")} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Filtres */}
      <View style={styles.chips}>
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => {
                setFilter(f.key);
                setVisible(PAGE);
              }}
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
        keyboardShouldPersistTaps="handled"
        onEndReachedThreshold={0.5}
        onEndReached={() =>
          setVisible((v) => (v < filtered.length ? v + PAGE : v))
        }
        initialNumToRender={9}
        maxToRenderPerBatch={9}
        windowSize={5}
        removeClippedSubviews
        ListEmptyComponent={
          <Text
            style={{
              color: colors.textSecondary,
              textAlign: "center",
              marginTop: 24,
            }}
          >
            {query ? "Aucun oiseau ne correspond à la recherche." : "Aucune espèce dans cette catégorie."}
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
              {/* Une espèce pas encore vue : une simple icône (un SVG par espèce serait trop lourd). */}
              {item.discovered ? (
                <BirdAvatar colors={item.colors} size={Math.floor(cardW * 0.8)} />
              ) : (
                <Ionicons name="help" size={Math.floor(cardW * 0.4)} color="#C5CBDA" />
              )}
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
              {item.name}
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
                  <BirdAvatar
                    colors={selected.discovered ? selected.colors : null}
                    size={104}
                  />
                </View>

                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  {selected.name}
                </Text>
                <Text style={[styles.latin, { color: colors.textSecondary }]}>
                  {selected.id}
                </Text>

                <View style={styles.infos}>
                  {selected.discovered ? (
                    <>
                      <InfoRow
                        label="Première observation"
                        value={formatDayFR(selected.firstSeen)}
                      />
                      <InfoRow
                        label="Observations"
                        value={String(selected.count)}
                      />
                    </>
                  ) : (
                    <InfoRow label="Statut" value="Pas encore observée" />
                  )}
                </View>

                {selected.discovered && (
                  <SpeciesPhotos
                    speciesId={selected.id}
                    textColor={colors.text}
                  />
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
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 0 },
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