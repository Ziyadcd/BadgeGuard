import React, { useState } from "react";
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
import { useAuth } from "../context/AuthContext";
import { useRouter } from "expo-router";
export default function LoginScreen() {
        const router = useRouter();
  const { login } = useAuth();
const { user } = useAuth();
  const [identifiant, setIdentifiant] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [afficherMdp, setAfficherMdp] = useState(false);
  const [status, setStatus] = useState(null); // { type: "success" | "error", text: string }
  const [chargement, setChargement] = useState(false);

  async function handleConnexion() {
    setStatus(null);

    if (!identifiant.trim() || !motDePasse.trim()) {
      setStatus({ type: "error", text: "Not right" });
      return;
    }

    try {
      setChargement(true);
      await login(identifiant, motDePasse);
      setStatus({ type: "success", text: "Login" });
      router.replace("/dashboard")
    } catch (err) {
      setStatus({ type: "error", text: "Not right" });
    } finally {
      setChargement(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.ecran}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.conteneur}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.enTete}>
          <View style={styles.badgeLogo}>
            <Text style={styles.badgeTexte}>BG</Text>
          </View>
          <Text style={styles.titreApp}>BadgeGuard {user?.nom} test</Text>
          <Text style={styles.sousTitre}>
            Contrôle d&apos;accès &amp; gestion des badges
          </Text>
        </View>

        <View style={styles.carte}>
          <Text style={styles.titreCarte}>Connexion</Text>
          <Text style={styles.descriptionCarte}>
            Connectez-vous pour accéder à votre espace.
          </Text>

          {status ? (
            <View
              style={[
                styles.boiteMessage,
                status.type === "success"
                  ? styles.boiteSucces
                  : styles.boiteErreur,
              ]}
            >
              <Text
                style={[
                  styles.texteMessage,
                  status.type === "success"
                    ? styles.texteSucces
                    : styles.texteErreur,
                ]}
              >
                {status.text}
              </Text>
            </View>
          ) : null}

          <View style={styles.groupeChamp}>
            <Text style={styles.label}>Identifiant</Text>
            <TextInput
              style={styles.champ}
              placeholder="Ex. admin ou ziyad"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoCorrect={false}
              value={identifiant}
              onChangeText={(texte) => {
                setIdentifiant(texte);
                if (status) setStatus(null);
              }}
            />
          </View>

          <View style={styles.groupeChamp}>
            <Text style={styles.label}>Mot de passe</Text>
            <View style={styles.ligneMotDePasse}>
              <TextInput
                style={styles.champMotDePasse}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!afficherMdp}
                autoCapitalize="none"
                autoCorrect={false}
                value={motDePasse}
                onChangeText={(texte) => {
                  setMotDePasse(texte);
                  if (status) setStatus(null);
                }}
              />
              <Pressable
                style={styles.boutonOeil}
                onPress={() => setAfficherMdp((prev) => !prev)}
              >
                <Text style={styles.texteOeil}>
                  {afficherMdp ? "Masquer" : "Afficher"}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.boutonConnexion,
              pressed && styles.boutonPresse,
              chargement && styles.boutonDesactive,
            ]}
            onPress={handleConnexion}
            disabled={chargement}
          >
            {chargement ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.texteBouton}>Se connecter</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  conteneur: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  enTete: {
    alignItems: "center",
    marginBottom: 24,
  },
  badgeLogo: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  badgeTexte: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 1,
  },
  titreApp: {
    color: "#F8FAFC",
    fontSize: 28,
    fontWeight: "700",
  },
  sousTitre: {
    color: "#94A3B8",
    fontSize: 14,
    marginTop: 4,
    textAlign: "center",
  },
  carte: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 22,
    elevation: 6,
  },
  titreCarte: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
  },
  descriptionCarte: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    marginBottom: 18,
  },
  boiteMessage: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    alignItems: "center",
  },
  boiteSucces: {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC",
  },
  boiteErreur: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  texteMessage: {
    fontSize: 14,
    fontWeight: "700",
  },
  texteSucces: {
    color: "#15803D",
  },
  texteErreur: {
    color: "#B91C1C",
  },
  groupeChamp: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 6,
  },
  champ: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
    backgroundColor: "#F8FAFC",
  },
  ligneMotDePasse: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
  },
  champMotDePasse: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
  },
  boutonOeil: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  texteOeil: {
    color: "#2563EB",
    fontSize: 13,
    fontWeight: "600",
  },
  boutonConnexion: {
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  boutonPresse: {
    backgroundColor: "#1D4ED8",
  },
  boutonDesactive: {
    opacity: 0.7,
  },
  texteBouton: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});