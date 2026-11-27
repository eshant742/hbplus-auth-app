import React, { useEffect, useMemo } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";
import ProtectedRoute from "../components/ProtectedRoute";
import { COLORS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import DashboardScreen from "../screens/DashboardScreen";
import LoginScreen from "../screens/LoginScreen";

const Stack = createNativeStackNavigator();

function ProtectedDashboard() {
  return (
    <ProtectedRoute>
      <DashboardScreen />
    </ProtectedRoute>
  );
}

function isOAuthRedirectCallback() {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  const hash = window.location.hash || "";
  const search = window.location.search || "";
  return (
    hash.includes("id_token=") ||
    hash.includes("access_token=") ||
    search.includes("code=") ||
    search.includes("state=")
  );
}

export default function AppNavigator() {
  const { isAuthenticated, initializing } = useAuth();

  // Keep the browser URL bar synchronized with route protection state so
  // direct navigation to /dashboard while signed out redirects to /login.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    if (initializing || isOAuthRedirectCallback()) return;

    const currentPath = window.location.pathname;
    const targetPath = isAuthenticated ? "/dashboard" : "/login";

    if (currentPath !== targetPath) {
      window.history.replaceState(window.history.state, "", targetPath);
    }
  }, [isAuthenticated, initializing]);

  const linking = useMemo(
    () => ({
      prefixes: [],
      config: {
        screens: isAuthenticated
          ? { Dashboard: "dashboard" }
          : { Login: "login" },
      },
      getStateFromPath() {
        return {
          routes: [{ name: isAuthenticated ? "Dashboard" : "Login" }],
        };
      },
    }),
    [isAuthenticated]
  );

  if (initializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Verifying workspace session…</Text>
      </View>
    );
  }

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name="Dashboard" component={ProtectedDashboard} />
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
    padding: 24,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
});
