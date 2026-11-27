import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { FIREBASE_CONFIG, getConfigStatus } from "./env";
import { initFirebaseAuth } from "./firebaseAuth";

const status = getConfigStatus();

// Avoid passing completely blank config so initializeApp remains safe if .env isn't set yet.
const safeConfig = status.firebaseReady
  ? FIREBASE_CONFIG
  : {
      apiKey: FIREBASE_CONFIG.apiKey || "unconfigured-api-key",
      authDomain: FIREBASE_CONFIG.authDomain || "unconfigured.firebaseapp.com",
      projectId: FIREBASE_CONFIG.projectId || "unconfigured-project",
      storageBucket: FIREBASE_CONFIG.storageBucket || "unconfigured.appspot.com",
      messagingSenderId: FIREBASE_CONFIG.messagingSenderId || "000000000000",
      appId: FIREBASE_CONFIG.appId || "1:000000000000:web:000000000000",
    };

const app = getApps().length === 0 ? initializeApp(safeConfig) : getApp();
const auth = initFirebaseAuth(app);
const db = getFirestore(app);

export { app, auth, db };
