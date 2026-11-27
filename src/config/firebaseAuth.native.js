import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getAuth,
  initializeAuth,
  getReactNativePersistence,
} from "firebase/auth";

export function initFirebaseAuth(app) {
  // Fast Refresh reloads modules without tearing down the Firebase app instance,
  // so calling initializeAuth twice throws auth/already-initialized.
  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (err) {
    if (err?.code === "auth/already-initialized") {
      return getAuth(app);
    }
    throw err;
  }
}
