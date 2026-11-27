import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import LoginScreen from "../screens/LoginScreen";

/**
 * Route-level guard preventing unauthenticated or unauthorized users
 * from rendering protected screens or role-gated views.
 */
export default function ProtectedRoute({
  children,
  requiredRole = null,
  fallback = null,
}) {
  const { isAuthenticated, userRole, initializing } = useAuth();

  if (initializing) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loaderText}>Checking workspace session…</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return fallback || <LoginScreen />;
  }

  if (requiredRole && userRole !== requiredRole) {
    return (
      <View style={styles.deniedContainer}>
        <Text style={styles.deniedTitle}>Insufficient permissions</Text>
        <Text style={styles.deniedBody}>
          This section requires {requiredRole} privileges.
        </Text>
      </View>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
    padding: 24,
  },
  loaderText: {
    marginTop: 14,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  deniedContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
    padding: 24,
  },
  deniedTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  deniedBody: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
});
