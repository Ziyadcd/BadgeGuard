import * as SQLite from "expo-sqlite";

let db;

export async function getDB() {
  if (!db) {
    db = await SQLite.openDatabaseAsync("database.db");
  }
  return db;
}

export async function initDB() {
  const database = await getDB();
  await database.execAsync(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      login TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      nom TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Agent'
    );
    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom_visiteur TEXT NOT NULL,
      appartement TEXT NOT NULL,
      motif TEXT NOT NULL,
      heure_entree TEXT NOT NULL,
      heure_sortie TEXT,
      agent_id INTEGER NOT NULL,
      FOREIGN KEY (agent_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      priorite TEXT NOT NULL,
      statut TEXT NOT NULL DEFAULT 'Ouvert',
      date TEXT NOT NULL,
      agent_id INTEGER NOT NULL,
      FOREIGN KEY (agent_id) REFERENCES users(id)
    );
  `);


  await database.runAsync(
    `INSERT OR IGNORE INTO users (login, password, nom, role) VALUES (?, ?, ?, ?);`,
    ["admin", "1234", "Administrateur", "Superviseur"]
  );
  await database.runAsync(
    `INSERT OR IGNORE INTO users (login, password, nom, role) VALUES (?, ?, ?, ?);`,
    ["ziyad", "2026", "Ziyad", "Agent Sécurité"]
  );
}

export async function createUser({ login, password, nom, role = "Agent" }) {
  const db = await getDB();

  const cleanLogin = login.trim();
  const cleanNom = nom.trim();

  if (!cleanLogin || !password || !cleanNom) {
    throw new Error("Tous les champs sont obligatoires.");
  }

  try {
    const result = await db.runAsync(
      `INSERT INTO users (login, password, nom, role) VALUES (?, ?, ?, ?);`,
      [cleanLogin, password, cleanNom, role]
    );

    return {
      id: result.lastInsertRowId,
      login: cleanLogin,
      nom: cleanNom,
      role,
    };
  } catch (err) {
    if (String(err?.message || "").includes("UNIQUE")) {
      throw new Error("Cet identifiant est déjà utilisé.");
    }
    throw err;
  }
}
export async function verifyUserCredentials(login, password) {
  const database = await getDB();
  return await database.getFirstAsync(
    `SELECT id, login, nom, role FROM users WHERE login = ? AND password = ?;`,
    [login.trim(), password]
  );
}

export async function getAllUsers() {
  const database = await getDB();
  return await database.getAllAsync(
    `SELECT id, login, nom, role FROM users ORDER BY id DESC;`
  );
}

// ==================== VISITS ====================

export async function addVisit({ nomVisiteur, appartement, motif, agentId }) {
  const database = await getDB();
  const cleanName = nomVisiteur.trim();
  const cleanApt = appartement.trim();
  const cleanMotif = motif.trim();

  if (!cleanName || !cleanApt || !cleanMotif) {
    throw new Error("Tous les champs sont obligatoires.");
  }

  // Rule: A visitor cannot have two active entries at the same time
  const activeVisit = await database.getFirstAsync(
    `SELECT id FROM visits WHERE LOWER(nom_visiteur) = LOWER(?) AND heure_sortie IS NULL;`,
    [cleanName]
  );
  if (activeVisit) {
    throw new Error("Ce visiteur a déjà une entrée en cours.");
  }

  const now = new Date().toISOString();
  const result = await database.runAsync(
    `INSERT INTO visits (nom_visiteur, appartement, motif, heure_entree, heure_sortie, agent_id)
     VALUES (?, ?, ?, ?, NULL, ?);`,
    [cleanName, cleanApt, cleanMotif, now, agentId]
  );
  return result.lastInsertRowId;
}

export async function getVisits() {
  const database = await getDB();
  return await database.getAllAsync(`
    SELECT v.*, u.nom AS agent_nom
    FROM visits v
    LEFT JOIN users u ON v.agent_id = u.id
    ORDER BY v.id DESC;
  `);
}
export async function recordVisitExit(visitId) {
  const database = await getDB();
  const now = new Date().toISOString();
  await database.runAsync(
    `UPDATE visits SET heure_sortie = ? WHERE id = ? AND heure_sortie IS NULL;`,
    [now, visitId]
  );
}

export async function deleteVisit(visitId) {
  const database = await getDB();
  await database.runAsync(`DELETE FROM visits WHERE id = ?;`, [visitId]);
}

// ==================== INCIDENTS ====================

export async function addIncident({ type, description, priorite, agentId }) {
  const database = await getDB();
  const cleanType = type.trim();
  const cleanDesc = description.trim();

  if (!cleanType || !cleanDesc || !priorite) {
    throw new Error("Tous les champs sont obligatoires.");
  }

  const now = new Date().toISOString();
  const result = await database.runAsync(
    `INSERT INTO incidents (type, description, priorite, statut, date, agent_id)
     VALUES (?, ?, ?, 'Ouvert', ?, ?);`,
    [cleanType, cleanDesc, priorite, now, agentId]
  );
  return result.lastInsertRowId;
}

export async function getIncidents() {
  const database = await getDB();
  return await database.getAllAsync(`
    SELECT i.*, u.nom AS agent_nom
    FROM incidents i
    LEFT JOIN users u ON i.agent_id = u.id
    ORDER BY i.id DESC;
  `);
}

export async function resolveIncident(incidentId) {
  const database = await getDB();
  await database.runAsync(
    `UPDATE incidents SET statut = 'Résolu' WHERE id = ?;`,
    [incidentId]
  );
}

export async function deleteIncident(incidentId) {
  const database = await getDB();
  await database.runAsync(`DELETE FROM incidents WHERE id = ?;`, [incidentId]);
}

// ==================== DASHBOARD STATS ====================

export async function getDashboardStats() {
  const database = await getDB();
  const todayPrefix = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  const presentRow = await database.getFirstAsync(
    `SELECT COUNT(*) AS count FROM visits WHERE heure_sortie IS NULL;`
  );
  const todayRow = await database.getFirstAsync(
    `SELECT COUNT(*) AS count FROM visits WHERE heure_entree LIKE ?;`,
    [`${todayPrefix}%`]
  );
  const openIncidentsRow = await database.getFirstAsync(
    `SELECT COUNT(*) AS count FROM incidents WHERE statut = 'Ouvert';`
  );

  return {
    visiteursPresents: presentRow?.count || 0,
    entreesDuJour: todayRow?.count || 0,
    incidentsOuverts: openIncidentsRow?.count || 0,
  };
}