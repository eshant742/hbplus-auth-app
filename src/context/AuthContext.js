import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import {
  GoogleAuthProvider,
  getIdTokenResult,
  onAuthStateChanged,
  signInWithCredential,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { Platform } from "react-native";
import {
  ALLOWED_DOMAIN,
  DOMAIN_ERROR_MESSAGE,
  GOOGLE_OAUTH_CONFIG,
  USER_ROLES,
  getConfigStatus,
} from "../config/env";
import { auth } from "../config/firebase";
import { syncUserProfile } from "../services/userService";
import { decodeJwtPayload, isAllowedDomain } from "../utils/domain";

WebBrowser.maybeCompleteAuthSession();

const AuthContext = createContext(null);

function extractSessionMeta(tokenResult) {
  if (!tokenResult) return null;
  return {
    provider: tokenResult.signInProvider || "google.com",
    issuedAt: tokenResult.issuedAtTime || null,
    expiresAt: tokenResult.expirationTime || null,
    storageLayer:
      Platform.OS === "web"
        ? "Browser IndexedDB (Firebase SDK)"
        : "AsyncStorage (Firebase SDK)",
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [sessionMeta, setSessionMeta] = useState(null);
  const [dbSynced, setDbSynced] = useState(false);

  const [initializing, setInitializing] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState(null);

  const configStatus = useMemo(() => getConfigStatus(), []);
  const rejectingDomainRef = useRef(false);

  const redirectUri = useMemo(() => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      return window.location.origin;
    }
    return undefined;
  }, []);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId:
      GOOGLE_OAUTH_CONFIG.clientId ||
      GOOGLE_OAUTH_CONFIG.webClientId ||
      "unconfigured",
    webClientId: GOOGLE_OAUTH_CONFIG.webClientId || "unconfigured",
    androidClientId: GOOGLE_OAUTH_CONFIG.androidClientId || "unconfigured",
    iosClientId: GOOGLE_OAUTH_CONFIG.iosClientId || "unconfigured",
    selectAccount: true,
    ...(redirectUri ? { redirectUri } : {}),
  });

  const applyVerifiedUser = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setUser(null);
      setProfile(null);
      setSessionMeta(null);
      setDbSynced(false);
      if (rejectingDomainRef.current) {
        rejectingDomainRef.current = false;
      }
      return;
    }

    const emailValid =
      isAllowedDomain(firebaseUser.email, ALLOWED_DOMAIN) &&
      firebaseUser.emailVerified !== false;

    if (!emailValid) {
      rejectingDomainRef.current = true;
      setUser(null);
      setProfile(null);
      setSessionMeta(null);
      setDbSynced(false);
      setAuthError(DOMAIN_ERROR_MESSAGE);
      try {
        await firebaseSignOut(auth);
      } catch (err) {
        console.warn("Sign out after rejected domain failed:", err);
      }
      return;
    }

    try {
      const [tokenResult, syncResult] = await Promise.all([
        getIdTokenResult(firebaseUser).catch(() => null),
        syncUserProfile(firebaseUser),
      ]);

      setUser(firebaseUser);
      setProfile(syncResult.profile);
      setDbSynced(syncResult.synced);
      setSessionMeta(extractSessionMeta(tokenResult));
      setAuthError(null);
    } catch (err) {
      console.error("Failed to hydrate authenticated session:", err);
      setAuthError("Unable to verify your workspace session. Please try again.");
    }
  }, []);

  useEffect(() => {
    if (!configStatus.firebaseReady) {
      setInitializing(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      await applyVerifiedUser(firebaseUser);
      setInitializing(false);
      setIsAuthenticating(false);
    });

    return unsubscribe;
  }, [applyVerifiedUser, configStatus.firebaseReady]);

  const completeGoogleOAuth = useCallback(
    async (oauthResponse) => {
      const idToken =
        oauthResponse.params?.id_token ||
        oauthResponse.authentication?.idToken ||
        null;
      const accessToken =
        oauthResponse.params?.access_token ||
        oauthResponse.authentication?.accessToken ||
        null;

      if (!idToken && !accessToken) {
        setAuthError("Google did not return valid credentials. Please try again.");
        setIsAuthenticating(false);
        return;
      }

      // Fast pre-check on JWT claims before touching Firebase session state.
      if (idToken) {
        const claims = decodeJwtPayload(idToken);
        if (claims?.email && !isAllowedDomain(claims.email, ALLOWED_DOMAIN)) {
          setAuthError(DOMAIN_ERROR_MESSAGE);
          setIsAuthenticating(false);
          return;
        }
      }

      try {
        const credential = GoogleAuthProvider.credential(idToken, accessToken);
        await signInWithCredential(auth, credential);
        // onAuthStateChanged triggers applyVerifiedUser and clears isAuthenticating.
      } catch (err) {
        console.error("Firebase sign-in failed:", err);
        setAuthError(
          err?.code === "auth/network-request-failed"
            ? "Network error while signing in. Check your connection and retry."
            : "Authentication failed. Please try again."
        );
        setIsAuthenticating(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!response) return;

    if (response.type === "success") {
      completeGoogleOAuth(response);
      return;
    }

    if (response.type === "error") {
      setAuthError(
        response.error?.message || "Google sign-in failed. Please try again."
      );
      setIsAuthenticating(false);
      return;
    }

    // User dismissed or cancelled the OAuth prompt.
    setIsAuthenticating(false);
  }, [response, completeGoogleOAuth]);

  const signIn = useCallback(async () => {
    setAuthError(null);

    if (!configStatus.firebaseReady || !configStatus.googleOAuthReady) {
      setAuthError(
        `App configuration incomplete. Missing: ${configStatus.missingKeys.join(", ")}. Check .env setup instructions.`
      );
      return;
    }

    if (!request) {
      setAuthError("Google sign-in is still initializing. Please wait a moment.");
      return;
    }

    setIsAuthenticating(true);
    try {
      const result = await promptAsync();
      if (result && result.type !== "success" && result.type !== "error") {
        setIsAuthenticating(false);
      }
    } catch (err) {
      console.error("Could not launch Google OAuth prompt:", err);
      setAuthError("Unable to open Google sign-in window. Check popup settings.");
      setIsAuthenticating(false);
    }
  }, [configStatus, promptAsync, request]);

  const signOut = useCallback(async () => {
    setIsAuthenticating(true);
    try {
      await firebaseSignOut(auth);
      setUser(null);
      setProfile(null);
      setSessionMeta(null);
      setDbSynced(false);
      setAuthError(null);
    } catch (err) {
      console.error("Sign out error:", err);
      setAuthError("Failed to log out cleanly. Please try again.");
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const [tokenResult, syncResult] = await Promise.all([
        getIdTokenResult(auth.currentUser, true),
        syncUserProfile(auth.currentUser),
      ]);
      setSessionMeta(extractSessionMeta(tokenResult));
      setProfile(syncResult.profile);
      setDbSynced(syncResult.synced);
    } catch (err) {
      console.warn("Session refresh failed:", err);
    }
  }, []);

  const clearError = useCallback(() => {
    setAuthError(null);
  }, []);

  const userRole = profile?.role || (user ? USER_ROLES.USER : null);
  const isAuthenticated = Boolean(
    user && isAllowedDomain(user.email, ALLOWED_DOMAIN)
  );

  const value = useMemo(
    () => ({
      user,
      profile,
      userRole,
      sessionMeta,
      dbSynced,
      isAuthenticated,
      initializing,
      isAuthenticating,
      authError,
      configStatus,
      requestReady: Boolean(request),
      signIn,
      signOut,
      refreshSession,
      clearError,
    }),
    [
      user,
      profile,
      userRole,
      sessionMeta,
      dbSynced,
      isAuthenticated,
      initializing,
      isAuthenticating,
      authError,
      configStatus,
      request,
      signIn,
      signOut,
      refreshSession,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}

export default AuthContext;
