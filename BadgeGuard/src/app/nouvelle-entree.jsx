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
import { addVisit } from "../db/database";

export default function NouvelleEntreeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [apartment, setApartment] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/visiteurs");
  }

  async function saveVisit() {
    if (savingRef.current) return;
    setError("");
    if (!name.trim() || !apartment.trim() || !reason.trim()) {
      setError("Tous les champs sont obligatoires.");
      return;
    }
    if (user?.id == null) {
      setError("Impossible d’identifier l’agent. Revenez à l’accueil.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      await addVisit({
        nomVisiteur: name.trim(),
        appartement: apartment.trim(),
        motif: reason.trim(),
        agentId: user.id,
      });
      router.dismissTo("/visiteurs");
    } catch (err) {
      setError(err?.message || "Impossible d’enregistrer la visite. Réessayez.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={goBack} style={styles.back}>
          <Text style={styles.backText}>‹ Retour</Text>
        </Pressable>
        <Text style={styles.title}>Nouvelle entrée</Text>
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.subtitle}>Enregistrer un visiteur</Text>
            <Text style={styles.hint}>
              L’heure d’entrée et l’agent sont enregistrés automatiquement.
            </Text>

            <Text style={styles.label}>Nom du visiteur</Text>
            <TextInput
              accessibilityLabel="Nom du visiteur"
              style={styles.input}
              placeholder="Ex. Sara Amrani"
              placeholderTextColor="#64748B"
              value={name}
              onChangeText={setName}
              editable={!saving}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Appartement</Text>
            <TextInput
              accessibilityLabel="Appartement"
              style={styles.input}
              placeholder="Ex. B-12"
              placeholderTextColor="#64748B"
              value={apartment}
              onChangeText={setApartment}
              editable={!saving}
              autoCapitalize="characters"
            />

            <Text style={styles.label}>Motif de la visite</Text>
            <TextInput
              accessibilityLabel="Motif de la visite"
              style={[styles.input, styles.multiline]}
              placeholder="Ex. Visite familiale"
              placeholderTextColor="#64748B"
              value={reason}
              onChangeText={setReason}
              editable={!saving}
              multiline
              textAlignVertical="top"
            />

            {!!error && (
              <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: saving }}
              disabled={saving}
              onPress={saveVisit}
              style={({ pressed }) => [
                styles.submit,
                (pressed || saving) && styles.dimmed,
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>Enregistrer l’entrée</Text>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={goBack}
              style={styles.cancel}
            >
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