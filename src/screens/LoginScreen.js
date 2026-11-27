import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { ALLOWED_DOMAIN } from "../config/env";
import { COLORS, RADIUS, SHADOWS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";

export default function LoginScreen() {
  const {
    signIn,
    isAuthenticating,
    authError,
    clearError,
    configStatus,
  } = useAuth();
  const { width } = useWindowDimensions();
  const isCompact = width < 440;

  const missingConfig =
    !configStatus.firebaseReady || !configStatus.googleOAuthReady;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          isCompact && styles.scrollContainerCompact,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.wrapper}>
          <View style={styles.brandHeader}>
            <View style={styles.logoMark}>
              <Text style={styles.logoMarkText}>HB+</Text>
            </View>
            <Text style={styles.brandTitle}>HB+ Workspace</Text>
            <Text style={styles.brandSubtitle}>
              Fitness · Nutrition · Mental Health
            </Text>
          </View>

          <View style={[styles.card, isCompact && styles.cardCompact]}>
            <Text style={styles.heading}>Sign in to continue</Text>
            <Text style={styles.subheading}>
              Access is restricted to team members with a verified{" "}
              <Text style={styles.domainInline}>@{ALLOWED_DOMAIN}</Text> Google
              account.
            </Text>

            {authError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Feather
                  name="alert-circle"
                  size={18}
                  color={COLORS.error}
                  style={styles.bannerIcon}
                />
                <Text style={styles.errorText}>{authError}</Text>
                <TouchableOpacity
                  onPress={clearError}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel="Dismiss error"
                >
                  <Feather name="x" size={16} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            ) : null}

            {missingConfig ? (
              <View style={styles.configNotice}>
                <Feather
                  name="tool"
                  size={15}
                  color={COLORS.warning}
                  style={styles.bannerIcon}
                />
                <View style={styles.configTextWrap}>
                  <Text style={styles.configTitle}>Setup required</Text>
                  <Text style={styles.configBody}>
                    Add your Firebase and Google OAuth values in{" "}
                    <Text style={styles.mono}>.env</Text> (missing:{" "}
                    {configStatus.missingKeys.join(", ")}).
                  </Text>
                </View>
              </View>
            ) : null}

            <GoogleSignInButton
              onPress={signIn}
              loading={isAuthenticating}
            />

            <View style={styles.policyRow}>
              <Feather name="lock" size={13} color={COLORS.textMuted} />
              <Text style={styles.policyText}>
                Only @{ALLOWED_DOMAIN} accounts are authorized
              </Text>
            </View>
          </View>

          <Text style={styles.footerCaption}>
            Protected by Google OAuth 2.0 & Firebase Authentication
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 36,
  },
  scrollContainerCompact: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  wrapper: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
  },
  brandHeader: {
    alignItems: "center",
    marginBottom: 28,
  },
  logoMark: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  logoMarkText: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  card: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    ...SHADOWS.card,
  },
  cardCompact: {
    padding: 22,
  },
  heading: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  subheading: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    marginBottom: 22,
  },
  domainInline: {
    color: COLORS.accent,
    fontWeight: "600",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: COLORS.errorSoft,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    borderRadius: RADIUS.sm,
    padding: 12,
    marginBottom: 18,
  },
  bannerIcon: {
    marginTop: 1,
    marginRight: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.error,
    fontWeight: "500",
    marginRight: 8,
  },
  configNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.sm,
    padding: 12,
    marginBottom: 18,
  },
  configTextWrap: {
    flex: 1,
  },
  configTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.warning,
    marginBottom: 2,
  },
  configBody: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.warning,
  },
  mono: {
    fontWeight: "700",
  },
  policyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 7,
  },
  policyText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  footerCaption: {
    marginTop: 20,
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: "center",
  },
});
