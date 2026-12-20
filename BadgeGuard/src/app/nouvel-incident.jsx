import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { addIncident } from "../db/database";

const priorities = ["Faible", "Moyenne", "Haute"];

export default function NouvelIncidentScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/incidents");
  }

  async function saveIncident() {
    if (savingRef.current) return;
    setError("");
    if (!type.trim() || !description.trim() || !priority) {
      setError("Renseignez le type, la description et la priorité.");
      return;
    }
    if (user?.id == null) {
      setError("Impossible d’identifier l’agent. Revenez à l’accueil.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      await addIncident({
        type: type.trim(),
        description: description.trim(),
        priorite: priority,
        agentId: user.id,
      });
      router.dismissTo("/incidents");
    } catch {
      setError("Impossible d’enregistrer l’incident. Réessayez.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={goBack} style={styles.back} disabled={saving}>
          <Text style={styles.backText}>‹ Retour</Text>
        </Pressable>
        <Text style={styles.title}>Nouvel incident</Text>
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.subtitle}>Déclarer un incident</Text>
            <Text style={styles.hint}>
              La date et l’agent sont enregistrés automatiquement. Le statut initial est « Ouvert ».
            </Text>

            <Text style={styles.label}>Type d’incident</Text>
            <TextInput
              accessibilityLabel="Type d’incident"
              style={styles.input}
              placeholder="Ex. Dégât matériel"
              placeholderTextColor="#64748B"
              value={type}
              onChangeText={setType}
              editable={!saving}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              accessibilityLabel="Description"
              style={[styles.input, styles.multiline]}
              placeholder="Décrivez brièvement l’incident"
              placeholderTextColor="#64748B"
              value={description}
              onChangeText={setDescription}
              editable={!saving}
              multiline
              textAlignVertical="top"
            />

            <Text style={styles.label}>Priorité</Text>
            <View style={styles.priorities}>
              {priorities.map((option) => {
                const selected = priority === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected, disabled: saving }}
                    disabled={saving}
                    onPress={() => setPriority(option)}
                    style={[styles.priority, selected && styles.selectedPriority]}
                  >
                    <Text style={[styles.priorityText, selected && styles.selectedText]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: saving }}
              disabled={saving}
              onPress={saveIncident}
              style={({ pressed }) => [styles.submit, (pressed || saving) && styles.dimmed]}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>Enregistrer l’incident</Text>
              )}
            </Pressable>
            <Pressable accessibilityRole="button" disabled={saving} onPress={goBack} style={styles.cancel}>
              <Text style={styles.cancelText}>Annuler</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F1F5F9" },
  flex: { flex: 1 },
  header: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 5,
  },
  back: { alignSelf: "flex-start", paddingVertical: 5 },
  backText: { color: "#DBEAFE", fontWeight: "600" },
  title: { color: "#FFFFFF", fontSize: 22, fontWeight: "700" },
  content: { padding: 16 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 18,
  },
  subtitle: { color: "#0F172A", fontSize: 19, fontWeight: "700" },
  hint: { color: "#64748B", marginTop: 5, marginBottom: 8, lineHeight: 20 },
  label: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 15,
    marginBottom: 7,
  },
  input: {
    color: "#0F172A",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: "#FFFFFF",
  },
  multiline: { minHeight: 90 },
  priorities: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  priority: {
    backgroundColor: "#E2E8F0",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  selectedPriority: { backgroundColor: "#2563EB" },
  priorityText: { color: "#334155", fontWeight: "600" },
  selectedText: { color: "#FFFFFF" },
  error: {
    color: "#991B1B",
    backgroundColor: "#FEE2E2",
    padding: 10,
    borderRadius: 8,
    marginTop: 15,
  },
  submit: {
    backgroundColor: "#2563EB",
    borderRadius: 11,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dimmed: { opacity: 0.75 },
  submitText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  cancel: { alignItems: "center", padding: 12, marginTop: 4 },
  cancelText: { color: "#475569", fontWeight: "600" },
});