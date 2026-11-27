import { Platform } from "react-native";

function readValue(rawValue, fallback = "") {
  if (typeof rawValue !== "string") return fallback;
  const trimmed = rawValue.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function isPlaceholder(value) {
  if (!value) return true;
  return (
    value.startsWith("your-") ||
    value.startsWith("YOUR_") ||
    value.includes("EXAMPLE")
  );
}

function parseAdminEmails(rawList) {
  if (!rawList) return ["admin@hbplus.fit"];
  const list = rawList
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return list.length > 0 ? list : ["admin@hbplus.fit"];
}

export const ALLOWED_DOMAIN = readValue(
  process.env.EXPO_PUBLIC_ALLOWED_DOMAIN,
  "hbplus.fit"
).toLowerCase();

export const ADMIN_EMAILS = parseAdminEmails(
  process.env.EXPO_PUBLIC_ADMIN_EMAILS
);

export const USER_ROLES = {
  ADMIN: "admin",
  USER: "user",
};

export const DOMAIN_ERROR_MESSAGE =
  "Access restricted. Please login using your official domain email.";

export const FIREBASE_CONFIG = {
  apiKey: readValue(process.env.EXPO_PUBLIC_FIREBASE_API_KEY),
  authDomain: readValue(process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN),
  projectId: readValue(process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID),
  storageBucket: readValue(process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: readValue(
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
  ),
  appId: readValue(process.env.EXPO_PUBLIC_FIREBASE_APP_ID),
};

export const GOOGLE_OAUTH_CONFIG = {
  clientId: readValue(process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID),
  webClientId: readValue(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID),
  androidClientId: readValue(process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID),
  iosClientId: readValue(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID),
};

export function getConfigStatus() {
  const missingFirebase = [];
  if (isPlaceholder(FIREBASE_CONFIG.apiKey)) {
    missingFirebase.push("EXPO_PUBLIC_FIREBASE_API_KEY");
  }
  if (isPlaceholder(FIREBASE_CONFIG.authDomain)) {
    missingFirebase.push("EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN");
  }
  if (isPlaceholder(FIREBASE_CONFIG.projectId)) {
    missingFirebase.push("EXPO_PUBLIC_FIREBASE_PROJECT_ID");
  }
  if (isPlaceholder(FIREBASE_CONFIG.appId)) {
    missingFirebase.push("EXPO_PUBLIC_FIREBASE_APP_ID");
  }

  const activePlatformClientId = Platform.select({
    ios: GOOGLE_OAUTH_CONFIG.iosClientId || GOOGLE_OAUTH_CONFIG.clientId,
    android: GOOGLE_OAUTH_CONFIG.androidClientId || GOOGLE_OAUTH_CONFIG.clientId,
    default: GOOGLE_OAUTH_CONFIG.webClientId || GOOGLE_OAUTH_CONFIG.clientId,
  });

  const missingOAuth = [];
  if (isPlaceholder(activePlatformClientId)) {
    missingOAuth.push(
      Platform.select({
        ios: "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID",
        android: "EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID",
        default: "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID",
      })
    );
  }

  return {
    firebaseReady: missingFirebase.length === 0,
    googleOAuthReady: missingOAuth.length === 0,
    missingKeys: [...missingFirebase, ...missingOAuth],
  };
}
