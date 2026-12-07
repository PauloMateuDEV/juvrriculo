import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import fs from "fs";
import path from "path";

export interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

let firestoreInstance: ReturnType<typeof getFirestore> | null = null;
let isConfigured = false;
let configData: FirebaseAppletConfig | null = null;

function loadFirebaseConfig(): FirebaseAppletConfig | null {
  const configPath = path.resolve(process.cwd(), "firebase-applet-config.json");
  try {
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, "utf8")) as FirebaseAppletConfig;
    }
  } catch {
    // Ignore read error and fallback to env
  }

  if (process.env.FIREBASE_CONFIG) {
    try {
      return JSON.parse(process.env.FIREBASE_CONFIG) as FirebaseAppletConfig;
    } catch {
      // Ignore malformed env config
    }
  }

  if (process.env.VITE_FIREBASE_PROJECT_ID && process.env.VITE_FIREBASE_API_KEY) {
    return {
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      appId: process.env.VITE_FIREBASE_APP_ID || "",
      apiKey: process.env.VITE_FIREBASE_API_KEY,
      authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || `${process.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
      firestoreDatabaseId: process.env.VITE_FIREBASE_DATABASE_ID || "(default)",
      storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    };
  }

  return null;
}

try {
  configData = loadFirebaseConfig();
  if (configData?.projectId && configData?.apiKey) {
    const app = getApps().length === 0 ? initializeApp(configData) : getApps()[0];
    firestoreInstance = getFirestore(app, configData.firestoreDatabaseId);
    isConfigured = true;
  }
} catch (err: any) {
  console.warn("⚠️ Firebase config warning:", err?.message);
}

export const dbFirestore = firestoreInstance;
export const isFirebaseReady = () => isConfigured && Boolean(firestoreInstance);

export async function testFirebaseConnection() {
  if (!isFirebaseReady() || !dbFirestore || !configData) {
    return {
      status: "offline",
      message: "Firebase não está configurado no servidor.",
    };
  }

  const start = Date.now();
  try {
    const [statsSnap, jobsSnap] = await Promise.all([
      getDocFromServer(doc(dbFirestore, "public_stats", "summary")).catch(() => null),
      getDocs(
        query(collection(dbFirestore, "job_requests"), where("status", "in", ["publicada", "aberta"]))
      ).catch(() => null),
    ]);

    const latencyMs = Date.now() - start;
    const statsData = statsSnap?.exists() ? statsSnap.data() : null;

    return {
      status: "online",
      engine: "Firebase Firestore",
      projectId: configData.projectId,
      databaseId: configData.firestoreDatabaseId,
      message: "Conexão com Firebase Firestore ativa.",
      latencyMs,
      records: {
        profiles: typeof statsData?.total_profiles === "number" ? statsData.total_profiles : null,
        jobs: jobsSnap ? jobsSnap.size : null,
      },
    };
  } catch (err: any) {
    return {
      status: "error",
      engine: "Firebase Firestore",
      projectId: configData.projectId,
      databaseId: configData.firestoreDatabaseId,
      message: `Erro ao consultar Firestore: ${err?.message || "Falha de conexão"}`,
    };
  }
}
