import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { Platform } from "react-native";
import { USER_ROLES, getConfigStatus } from "../config/env";
import { db } from "../config/firebase";
import { extractEmailDomain, normalizeEmail, resolveUserRole } from "../utils/domain";

const USERS_COLLECTION = "users";
const FIRESTORE_TIMEOUT_MS = 4500;

function withTimeout(promise, ms = FIRESTORE_TIMEOUT_MS) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error("Database request timed out"));
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timerId);
  });
}

export async function syncUserProfile(firebaseUser) {
  const email = normalizeEmail(firebaseUser?.email);
  const domain = extractEmailDomain(email) || "";
  const fallbackRole = resolveUserRole(email);

  const fallbackProfile = {
    uid: firebaseUser.uid,
    email,
    domain,
    displayName: firebaseUser.displayName || email.split("@")[0] || "Team Member",
    photoURL: firebaseUser.photoURL || "",
    role: fallbackRole,
    platform: Platform.OS,
    emailVerified: Boolean(firebaseUser.emailVerified),
    lastLoginAt: new Date(),
  };

  if (!getConfigStatus().firebaseReady) {
    return {
      profile: fallbackProfile,
      synced: false,
      error: "Firebase is not configured yet.",
    };
  }

  try {
    const userRef = doc(db, USERS_COLLECTION, firebaseUser.uid);
    const snapshot = await withTimeout(getDoc(userRef));
    const existingData = snapshot.exists() ? snapshot.data() : null;
    const assignedRole = resolveUserRole(email, existingData?.role);

    const payload = {
      uid: firebaseUser.uid,
      email,
      domain,
      displayName: fallbackProfile.displayName,
      photoURL: fallbackProfile.photoURL,
      role: assignedRole,
      platform: Platform.OS,
      emailVerified: Boolean(firebaseUser.emailVerified),
      lastLoginAt: serverTimestamp(),
    };

    if (!existingData) {
      payload.createdAt = serverTimestamp();
    }

    await withTimeout(setDoc(userRef, payload, { merge: true }));

    return {
      profile: {
        ...existingData,
        ...fallbackProfile,
        role: assignedRole,
        createdAt: existingData?.createdAt || new Date(),
      },
      synced: true,
      error: null,
    };
  } catch (err) {
    return {
      profile: fallbackProfile,
      synced: false,
      error: err?.message || "Failed to sync user profile.",
    };
  }
}

export async function fetchUserDirectory() {
  if (!getConfigStatus().firebaseReady) {
    return {
      users: [],
      error: "Firebase is not configured yet.",
    };
  }

  try {
    const usersQuery = query(
      collection(db, USERS_COLLECTION),
      orderBy("lastLoginAt", "desc"),
      limit(50)
    );
    const snapshot = await withTimeout(getDocs(usersQuery));
    const users = snapshot.docs.map((entry) => ({
      id: entry.id,
      ...entry.data(),
    }));

    return { users, error: null };
  } catch (err) {
    return {
      users: [],
      error: err?.message || "Unable to load workspace directory.",
    };
  }
}

export async function updateUserRole(targetUid, nextRole) {
  if (nextRole !== USER_ROLES.ADMIN && nextRole !== USER_ROLES.USER) {
    throw new Error("Invalid role specified.");
  }

  const userRef = doc(db, USERS_COLLECTION, targetUid);
  await withTimeout(
    updateDoc(userRef, {
      role: nextRole,
      updatedAt: serverTimestamp(),
    })
  );
}
