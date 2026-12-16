import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";
import { getDashboardStats } from "../db/database";

export default function DashboardScreen() {
  const { user, sessionReady, logout } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState({
    visiteursPresents: 0,
    entreesDuJour: 0,
    incidentsOuverts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (sessionReady && !user) {
      router.replace("/login");
    }
  }, [sessionReady, user, router]);

  const isAdmin = user?.role === "ADMIN";

  const chargerStats = useCallback(async () => {
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error("Erreur chargement stats:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (sessionReady && user) {
        chargerStats();
      }
    }, [sessionReady, user, chargerStats])
  );

  function handleDeconnexion() {
    logout();
    router.replace("/login");
  }

  if (!sessionReady || !user) {
    return null;
  }

  return (
    <ScrollView
      style={styles.ecran}
      contentContainerStyle={styles.conteneur}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            chargerStats();
          }}
          tintColor="#2563EB"
        />
      }
    >
      {/* En-tête utilisateur & rôle */}
      <View style={styles.enTete}>
        <View>
          <Text style={styles.salutation}>Bonjour, {user?.nom}</Text>
          <Text style={styles.nomUtilisateur}>{user?.nom || "Agent"}</Text>
        </View>

        <View style={styles.actionsEntete}>
          <View
            style={[
              styles.badgeRole,
              isAdmin ? styles.badgeAdmin : styles.badgeAgent,
            ]}
          >
            <Text
              style={[
                styles.texteRole,
                isAdmin ? styles.texteAdmin : styles.texteAgent,
              ]}
            >
              {isAdmin ? "ADMINISTRATEUR" : "AGENT"}
            </Text>
          </View>

          <Pressable style={styles.boutonLogout} onPress={handleDeconnexion}>
            <Text style={styles.texteLogout}>Quitter</Text>
          </Pressable>
        </View>
      </View>

      {/* Chiffres clés (EF-03) */}
      <Text style={styles.titreSection}>Tableau de bord</Text>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2563EB"
          style={{ marginVertical: 24 }}
        />
      ) : (
        <View style={styles.grilleStats}>
          <View style={[styles.carteStat, styles.bordureBleue]}>
            <Text style={styles.valeurStat}>{stats.visiteursPresents}</Text>
            <Text style={styles.labelStat}>Visiteurs présents</Text>
          </View>

          <View style={[styles.carteStat, styles.bordureVerte]}>
            <Text style={styles.valeurStat}>{stats.entreesDuJour}</Text>
            <Text style={styles.labelStat}>Entrées du jour</Text>
          </View>

          <View style={[styles.carteStat, styles.bordureOrange]}>
            <Text style={styles.valeurStat}>{stats.incidentsOuverts}</Text>
            <Text style={styles.labelStat}>Incidents ouverts</Text>
          </View>
        </View>
      )}

      {/* Accès rapides */}
      <Text style={styles.titreSection}>Actions rapides</Text>

      <View style={styles.listeActions}>
        <Pressable
          style={({ pressed }) => [
            styles.boutonAction,
            styles.actionPrimaire,
            pressed && styles.presse,
          ]}
          onPress={() => router.push("/nouvelle-entree")}
        >
          <Text style={styles.titreActionBlanc}>+ Nouvelle entrée visiteur</Text>
          <Text style={styles.sousTitreActionBlanc}>
            Enregistrer l&apos;arrivée d&apos;un visiteur
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.boutonAction,
            styles.actionSecondaire,
            pressed && styles.presse,
          ]}
          onPress={() => router.push("/visiteurs")}
        >
          <Text style={styles.titreActionSombre}>Liste des visiteurs</Text>
          <Text style={styles.sousTitreActionSombre}>
            Rechercher, filtrer et enregistrer une sortie
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.boutonAction,
            styles.actionSecondaire,
            pressed && styles.presse,
          ]}
          onPress={() => router.push("/nouvel-incident")}
        >
          <Text style={styles.titreActionSombre}>Déclarer un incident</Text>
          <Text style={styles.sousTitreActionSombre}>
            Signaler une anomalie ou un problème de sécurité
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.boutonAction,
            styles.actionSecondaire,
            pressed && styles.presse,
          ]}
          onPress={() => router.push("/incidents")}
        >
          <Text style={styles.titreActionSombre}>Liste des incidents</Text>
          <Text style={styles.sousTitreActionSombre}>
            {isAdmin
              ? "Consulter et clôturer les incidents ouverts"
              : "Consulter le suivi des incidents"}
          </Text>
        </Pressable>

        {/* Réservé à l'Administrateur (EF-09) */}
        {isAdmin && (
          <Pressable
            style={({ pressed }) => [
              styles.boutonAction,
              styles.actionAdmin,
              pressed && styles.presse,
            ]}
            onPress={() => router.push("/gestion-agents")}
          >
            <Text style={styles.titreActionAdmin}>
              🛡️ Gestion des comptes agents
            </Text>
            <Text style={styles.sousTitreActionAdmin}>
              Ajouter ou consulter les agents et administrateurs
            </Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },
  conteneur: {
    padding: 20,
    paddingBottom: 36,
  },
  enTete: {
    backgroundColor: "#0F172A",
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  salutation: {
    color: "#94A3B8",
    fontSize: 13,
  },
  nomUtilisateur: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "700",
    marginTop: 2,
  },
  actionsEntete: {
    alignItems: "flex-end",
    gap: 8,
  },
  badgeRole: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeAdmin: {
    backgroundColor: "#DBEAFE",
  },
  badgeAgent: {
    backgroundColor: "#E2E8F0",
  },
  texteRole: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  texteAdmin: {
    color: "#1D4ED8",
  },
  texteAgent: {
    color: "#334155",
  },
  boutonLogout: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#1E293B",
  },
  texteLogout: {
    color: "#FCA5A5",
    fontSize: 12,
    fontWeight: "600",
  },
  titreSection: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 12,
  },
  grilleStats: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  carteStat: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderTopWidth: 4,
    elevation: 2,
  },
  bordureBleue: {
    borderTopColor: "#2563EB",
  },
  bordureVerte: {
    borderTopColor: "#16A34A",
  },
  bordureOrange: {
    borderTopColor: "#EA580C",
  },
  valeurStat: {
    fontSize: 26,
    fontWeight: "800",
    color: "#0F172A",
  },
  labelStat: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    fontWeight: "600",
  },
  listeActions: {
    gap: 12,
  },
  boutonAction: {
    borderRadius: 14,
    padding: 16,
    elevation: 2,
  },
  actionPrimaire: {
    backgroundColor: "#2563EB",
  },
  actionSecondaire: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  actionAdmin: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#93C5FD",
  },
  presse: {
    opacity: 0.85,
  },
  titreActionBlanc: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  sousTitreActionBlanc: {
    color: "#DBEAFE",
    fontSize: 12,
    marginTop: 3,
  },
  titreActionSombre: {
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "700",
  },
  sousTitreActionSombre: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 3,
  },
  titreActionAdmin: {
    color: "#1E3A8A",
    fontSize: 15,
    fontWeight: "700",
  },
  sousTitreActionAdmin: {
    color: "#1D4ED8",
    fontSize: 12,
    marginTop: 3,
  },
});