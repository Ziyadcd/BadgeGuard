import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { getVisits, recordVisitExit } from "../db/database";

const filters = [
  { value: "all", label: "Tous" },
  { value: "present", label: "Présents" },
  { value: "out", label: "Sortis" },
];

function searchableName(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("fr-FR");
}

export default function VisiteursScreen() {
  const router = useRouter();
  const [visits, setVisits] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [confirmationId, setConfirmationId] = useState(null);
  const [exitId, setExitId] = useState(null);
  const requestId = useRef(0);
  const exitInProgress = useRef(false);

  const loadVisits = useCallback(async (refresh = false) => {
    const currentRequest = ++requestId.current;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const rows = await getVisits();
      if (currentRequest === requestId.current) setVisits(rows);
    } catch {
      if (currentRequest === requestId.current) {
        setError("Impossible de charger les visites. Réessayez.");
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadVisits();
      return () => {
        requestId.current += 1;
      };
    }, [loadVisits])
  );

  const visibleVisits = useMemo(() => {
    const term = searchableName(query);
    return visits.filter((visit) => {
      const present = visit.heure_sortie == null;
      const matchesFilter =
        filter === "all" || (filter === "present" ? present : !present);
      return matchesFilter && searchableName(visit.nom_visiteur).includes(term);
    });
  }, [visits, query, filter]);

  async function confirmExit(id) {
    if (exitInProgress.current) return;
    exitInProgress.current = true;
    setExitId(id);
    setError("");
    try {
      await recordVisitExit(id);
      setConfirmationId(null);
      await loadVisits(true);
    } catch {
      setError("Impossible d’enregistrer la sortie. Réessayez.");
    } finally {
      exitInProgress.current = false;
      setExitId(null);
    }
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/dashboard");
  }

  function renderVisit({ item }) {
    const present = item.heure_sortie == null;
    const confirming = confirmationId === item.id;
    const processing = exitId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.name}>{item.nom_visiteur}</Text>
          <Text style={[styles.status, present ? styles.present : styles.out]}>
            {present ? "Présent" : "Sorti"}
          </Text>
        </View>
        <Text style={styles.detail}>Appartement : {item.appartement}</Text>
        <Text style={styles.detail}>Motif : {item.motif}</Text>
        <Text style={styles.detail}>Entrée : {formatDate(item.heure_entree)}</Text>
        {!present && (
          <Text style={styles.detail}>Sortie : {formatDate(item.heure_sortie)}</Text>
        )}
        {!!item.agent_nom && (
          <Text style={styles.detail}>Agent : {item.agent_nom}</Text>
        )}

        {present && !confirming && (
          <Pressable
            accessibilityRole="button"
            style={styles.outButton}
            onPress={() => setConfirmationId(item.id)}
            disabled={exitId != null}
          >
            <Text style={styles.outButtonText}>Enregistrer la sortie</Text>
          </Pressable>
        )}
        {present && confirming && (
          <View style={styles.confirmBox}>
            <Text style={styles.detail}>Confirmer la sortie de ce visiteur ?</Text>
            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                disabled={exitId != null}
                style={styles.outButton}
                onPress={() => confirmExit(item.id)}
              >
                <Text style={styles.outButtonText}>
                  {processing ? "Enregistrement…" : "Confirmer"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={exitId != null}
                style={styles.cancelButton}
                onPress={() => setConfirmationId(null)}
              >
                <Text style={styles.cancelText}>Annuler</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={goBack} style={styles.back}>
          <Text style={styles.backText}>‹ Retour</Text>
        </Pressable>
        <Text style={styles.title}>Visiteurs</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/nouvelle-entree")}
          style={styles.addButton}
        >
          <Text style={styles.addText}>+ Entrée</Text>
        </Pressable>
      </View>

      <View style={styles.controls}>
        <TextInput
          accessibilityLabel="Rechercher un visiteur par nom"
          style={styles.search}
          placeholder="Rechercher par nom"
          placeholderTextColor="#64748B"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
        />
        <View style={styles.filters}>
          {filters.map((option) => {
            const selected = filter === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.filter, selected && styles.selectedFilter]}
                onPress={() => setFilter(option.value)}
              >
                <Text style={[styles.filterText, selected && styles.selectedText]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => loadVisits(true)}>
            <Text style={styles.retry}>Actualiser</Text>
          </Pressable>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" style={styles.loading} />
      ) : (
        <FlatList
          data={visibleVisits}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderVisit}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadVisits(true)} />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              {query.trim() || filter !== "all"
                ? "Aucun visiteur ne correspond à la recherche."
                : "Aucune visite enregistrée pour le moment."}
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F1F5F9" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#0F172A",
    gap: 8,
  },
  back: { paddingVertical: 8 },
  backText: { color: "#DBEAFE", fontWeight: "600" },
  title: { color: "#FFFFFF", fontSize: 21, fontWeight: "700" },
  addButton: {
    backgroundColor: "#2563EB",
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  addText: { color: "#FFFFFF", fontWeight: "700" },
  controls: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  search: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    color: "#0F172A",
  },
  filters: { flexDirection: "row", gap: 8 },
  filter: {
    borderRadius: 20,
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  selectedFilter: { backgroundColor: "#2563EB" },
  filterText: { color: "#334155", fontWeight: "600" },
  selectedText: { color: "#FFFFFF" },
  list: { padding: 16, gap: 12, flexGrow: 1 },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 5,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 5,
  },
  name: { flex: 1, color: "#0F172A", fontSize: 18, fontWeight: "700" },
  status: {
    fontSize: 12,
    fontWeight: "700",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  present: { backgroundColor: "#DCFCE7", color: "#166534" },
  out: { backgroundColor: "#E2E8F0", color: "#334155" },
  detail: { color: "#475569", fontSize: 14, lineHeight: 20 },
  outButton: {
    alignSelf: "flex-start",
    backgroundColor: "#DBEAFE",
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 6,
  },
  outButtonText: { color: "#1D4ED8", fontWeight: "700" },
  confirmBox: { marginTop: 6 },
  confirmActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  cancelButton: { padding: 10 },
  cancelText: { color: "#475569", fontWeight: "600" },
  errorBox: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#FEE2E2",
    gap: 6,
  },
  errorText: { color: "#991B1B" },
  retry: { color: "#991B1B", fontWeight: "700" },
  loading: { marginTop: 32 },
  empty: { color: "#64748B", textAlign: "center", marginTop: 24 },
});