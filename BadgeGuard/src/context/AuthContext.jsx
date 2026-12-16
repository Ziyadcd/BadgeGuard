import { createContext, useContext, useEffect, useState } from "react";
import { createUser, initDB, verifyUserCredentials } from "../db/database";

const AuthContext = createContext(null);
const USER_STORAGE_KEY = "badgeguard_user";

function saveStoredUser(userData) {
  if (typeof window === "undefined" || !window.localStorage) return;
  if (userData) {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
  } else {
    window.localStorage.removeItem(USER_STORAGE_KEY);
  }
}

function loadStoredUser() {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [dbReady, setDbReady] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    const restoredUser = loadStoredUser();
    if (restoredUser) {
      setUser(restoredUser);
    }
    setSessionReady(true);
  }, []);

  useEffect(() => {
    async function setupDatabase() {
      try {
        await initDB();
        setDbReady(true);
        console.log("Database initialized successfully!");
      } catch (error) {
        console.error("Failed to initialize database:", error);
      }
    }

    setupDatabase();
  }, []);

  const login = async (identifiant, motDePasse) => {
    const foundUser = await verifyUserCredentials(identifiant, motDePasse);
    if (!foundUser) {
      throw new Error("Identifiant ou mot de passe incorrect.");
    }
    setUser(foundUser);
    saveStoredUser(foundUser);
    return foundUser;
  };

  const register = async (newUserData) => {
    const createdUser = await createUser(newUserData);
    setUser(createdUser);
    saveStoredUser(createdUser);
    return createdUser;
  };

  const logout = () => {
    setUser(null);
    saveStoredUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, dbReady, sessionReady, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}