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
import { getIncidents } from "../db/database";

const filters = [
  { value: "all", label: "Tous" },
  { value: "Ouvert", label: "Ouverts" },
  { value: "Résolu", label: "Résolus" },
];

function searchableText(value) {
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

function priorityStyle(priority) {
  if (priority === "Haute") return styles.high;
  if (priority === "Moyenne") return styles.medium;
  return styles.low;
}

export default function IncidentsScreen() {
  const router = useRouter();
  const [incidents, setIncidents] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const loadIncidents = useCallback(async (refresh = false) => {
    const currentRequest = ++requestId.current;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const rows = await getIncidents();
      if (currentRequest === requestId.current) setIncidents(rows);
    } catch {
      if (currentRequest === requestId.current) {
        setError("Impossible de charger les incidents. Réessayez.");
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
      loadIncidents();
      return () => {
        requestId.current += 1;
      };
    }, [loadIncidents])
  );

  const visibleIncidents = useMemo(() => {
    const term = searchableText(query);
    return incidents.filter((incident) => {
      const matchesStatus = filter === "all" || incident.statut === filter;
      const matchesQuery =
        searchableText(incident.type).includes(term) ||
        searchableText(incident.description).includes(term);
      return matchesStatus && matchesQuery;
    });
  }, [incidents, query, filter]);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/dashboard");
  }

  function renderIncident({ item }) {
    const resolved = item.statut === "Résolu";
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.name}>{item.type}</Text>
          <Text style={[styles.badge, resolved ? styles.resolved : styles.open]}>
            {item.statut}
          </Text>
        </View>
        <Text style={[styles.badge, priorityStyle(item.priorite)]}>
          Priorité : {item.priorite}
        </Text>
        <Text style={styles.description}>{item.description}</Text>
        <Text style={styles.detail}>Date : {formatDate(item.date)}</Text>
        {!!item.agent_nom && <Text style={styles.detail}>Agent : {item.agent_nom}</Text>}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={goBack} style={styles.back}>
          <Text style={styles.backText}>‹ Retour</Text>
        </Pressable>
        <Text style={styles.title}>Incidents</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/nouvel-incident")}
          style={styles.addButton}
        >
          <Text style={styles.addText}>+ Incident</Text>
        </Pressable>
      </View>

      <View style={styles.controls}>
        <TextInput
          accessibilityLabel="Rechercher un incident"
          style={styles.search}
          placeholder="Rechercher par type ou description"
          placeholderTextColor="#64748B"
          value={query}
          onChangeText={setQuery}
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
          <Pressable accessibilityRole="button" onPress={() => loadIncidents(true)}>
            <Text style={styles.retry}>Actualiser</Text>
          </Pressable>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" style={styles.loading} />
      ) : (
        <FlatList
          data={visibleIncidents}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderIncident}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadIncidents(true)} />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              {query.trim() || filter !== "all"
                ? "Aucun incident ne correspond à la recherche."
                : "Aucun incident déclaré pour le moment."}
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
    gap: 6,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  name: { flex: 1, color: "#0F172A", fontSize: 18, fontWeight: "700" },
  badge: {
    alignSelf: "flex-start",
    fontSize: 12,
    fontWeight: "700",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  open: { backgroundColor: "#FFEDD5", color: "#9A3412" },
  resolved: { backgroundColor: "#DCFCE7", color: "#166534" },
  high: { backgroundColor: "#FEE2E2", color: "#991B1B" },
  medium: { backgroundColor: "#FEF3C7", color: "#92400E" },
  low: { backgroundColor: "#DBEAFE", color: "#1D4ED8" },
  description: { color: "#334155", fontSize: 15, lineHeight: 21, marginVertical: 3 },
  detail: { color: "#475569", fontSize: 14, lineHeight: 20 },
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