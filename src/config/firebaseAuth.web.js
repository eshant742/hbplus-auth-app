import { getAuth } from "firebase/auth";

export function initFirebaseAuth(app) {
  return getAuth(app);
}
