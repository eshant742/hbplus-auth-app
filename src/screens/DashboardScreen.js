import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import AdminUsersPanel from "../components/AdminUsersPanel";
import ProtectedRoute from "../components/ProtectedRoute";
import { ALLOWED_DOMAIN, USER_ROLES } from "../config/env";
import { COLORS, RADIUS, SHADOWS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import { formatTimestamp, getInitials } from "../utils/domain";

export default function DashboardScreen() {
  const {
    user,
    profile,
    userRole,
    sessionMeta,
    dbSynced,
    isAuthenticating,
    signOut,
    refreshSession,
  } = useAuth();
  const { width } = useWindowDimensions();
  const [refreshingToken, setRefreshingToken] = useState(false);

  const isWide = width >= 768;
  const isAdmin = userRole === USER_ROLES.ADMIN;
  const displayName =
    profile?.displayName || user?.displayName || "Team Member";
  const email = profile?.email || user?.email || "";
  const photoURL = profile?.photoURL || user?.photoURL || "";
  const initials = getInitials(displayName, email);

  const handleRefreshSession = async () => {
    setRefreshingToken(true);
    await refreshSession();
    setRefreshingToken(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          !isWide && styles.contentCompact,
        ]}
      >
        <View style={styles.topBar}>
          <View style={styles.topBarLeft}>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>HB+</Text>
            </View>
            <View>
              <Text style={styles.topTitle}>Workspace Dashboard</Text>
              <Text style={styles.topSubtitle}>@{ALLOWED_DOMAIN}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={signOut}
            disabled={isAuthenticating}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Log out"
          >
            {isAuthenticating ? (
              <ActivityIndicator size="small" color={COLORS.error} />
            ) : (
              <>
                <Feather name="log-out" size={15} color={COLORS.error} />
                <Text style={styles.logoutText}>Log out</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.profileCard}>
          <View
            style={[
              styles.profileTop,
              !isWide && styles.profileTopCompact,
            ]}
          >
            {photoURL ? (
              <Image source={{ uri: photoURL }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}

            <View
              style={[
                styles.profileDetails,
                !isWide && styles.profileDetailsCompact,
              ]}
            >
              <View
                style={[
                  styles.nameLine,
                  !isWide && styles.nameLineCompact,
                ]}
              >
                <Text style={styles.profileName}>{displayName}</Text>
                <View
                  style={[
                    styles.roleBadge,
                    isAdmin ? styles.adminBadge : styles.userBadge,
                  ]}
                >
                  <Text
                    style={[
                      styles.roleBadgeText,
                      isAdmin ? styles.adminBadgeText : styles.userBadgeText,
                    ]}
                  >
                    {isAdmin ? "Admin" : "Member"}
                  </Text>
                </View>
              </View>

              <Text style={styles.profileEmail}>{email}</Text>

              <View
                style={[
                  styles.statusChips,
                  !isWide && styles.statusChipsCompact,
                ]}
              >
                <View style={styles.verifiedChip}>
                  <Feather
                    name="check-circle"
                    size={13}
                    color={COLORS.success}
                  />
                  <Text style={styles.verifiedChipText}>Domain verified</Text>
                </View>

                <View style={styles.neutralChip}>
                  <Feather
                    name={Platform.OS === "web" ? "globe" : "smartphone"}
                    size={13}
                    color={COLORS.textSecondary}
                  />
                  <Text style={styles.neutralChipText}>
                    {Platform.OS === "web"
                      ? "Web"
                      : Platform.OS === "ios"
                      ? "iOS"
                      : "Android"}
                  </Text>
                </View>

                <View style={styles.neutralChip}>
                  <Feather
                    name="database"
                    size={13}
                    color={COLORS.textSecondary}
                  />
                  <Text style={styles.neutralChipText}>
                    {dbSynced ? "Synced to Firestore" : "Session active"}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.gridRow, !isWide && styles.gridColumn]}>
          <View style={[styles.card, isWide && styles.gridCard]}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleGroup}>
                <Feather name="key" size={16} color={COLORS.accent} />
                <Text style={styles.cardTitle}>Session & Token Security</Text>
              </View>

              <TouchableOpacity
                style={styles.smallActionBtn}
                onPress={handleRefreshSession}
                disabled={refreshingToken}
                activeOpacity={0.75}
              >
                {refreshingToken ? (
                  <ActivityIndicator size="small" color={COLORS.accent} />
                ) : (
                  <Text style={styles.smallActionText}>Refresh</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.metaList}>
              <MetaRow
                label="Auth Provider"
                value={sessionMeta?.provider || "google.com"}
              />
              <MetaRow
                label="Persistence"
                value={
                  sessionMeta?.storageLayer ||
                  (Platform.OS === "web" ? "Browser IndexedDB" : "AsyncStorage")
                }
              />
              <MetaRow
                label="Token Issued"
                value={formatTimestamp(sessionMeta?.issuedAt)}
              />
              <MetaRow
                label="Token Expires"
                value={formatTimestamp(sessionMeta?.expiresAt)}
                last
              />
            </View>
          </View>

          <View style={[styles.card, isWide && styles.gridCard]}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleGroup}>
                <Feather name="sliders" size={16} color={COLORS.accent} />
                <Text style={styles.cardTitle}>Role Access Summary</Text>
              </View>
            </View>

            <View style={styles.permissionList}>
              <PermissionItem
                granted
                label="Official domain email validation"
              />
              <PermissionItem
                granted
                label="Protected dashboard route access"
              />
              <PermissionItem
                granted
                label="User profile synced in database"
              />
              <PermissionItem
                granted={isAdmin}
                label="Manage workspace user roles (Admin)"
              />
            </View>
          </View>
        </View>

        {isAdmin ? (
          <ProtectedRoute requiredRole={USER_ROLES.ADMIN}>
            <AdminUsersPanel
              currentUid={user?.uid}
              onRoleUpdated={handleRefreshSession}
            />
          </ProtectedRoute>
        ) : null}

        <Text style={styles.footerText}>
          HB+ Internal Portal · Access enforced for @{ALLOWED_DOMAIN}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function MetaRow({ label, value, last = false }) {
  return (
    <View style={[styles.metaRow, last && styles.metaRowLast]}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function PermissionItem({ granted, label }) {
  return (
    <View style={styles.permissionRow}>
      <Feather
        name={granted ? "check" : "lock"}
        size={15}
        color={granted ? COLORS.success : COLORS.textMuted}
      />
      <Text
        style={[
          styles.permissionLabel,
          !granted && styles.permissionLabelMuted,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 980,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingVertical: 28,
  },
  contentCompact: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  topBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  brandBadgeText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  topSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.errorSoft,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    minHeight: 36,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.error,
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    marginBottom: 20,
    ...SHADOWS.card,
  },
  profileTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  profileTopCompact: {
    flexDirection: "column",
    alignItems: "center",
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
  },
  avatarFallback: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.accent,
  },
  profileDetails: {
    flex: 1,
  },
  profileDetailsCompact: {
    alignItems: "center",
  },
  nameLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  nameLineCompact: {
    justifyContent: "center",
  },
  profileName: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  adminBadge: {
    backgroundColor: COLORS.adminBadgeBg,
  },
  userBadge: {
    backgroundColor: COLORS.userBadgeBg,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  adminBadgeText: {
    color: COLORS.adminBadgeText,
  },
  userBadgeText: {
    color: COLORS.userBadgeText,
  },
  profileEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  statusChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  statusChipsCompact: {
    justifyContent: "center",
  },
  verifiedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  verifiedChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.success,
  },
  neutralChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  neutralChipText: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  gridRow: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 20,
  },
  gridColumn: {
    flexDirection: "column",
    gap: 16,
    marginBottom: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    ...SHADOWS.card,
  },
  gridCard: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  cardTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  smallActionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accentSoft,
    minWidth: 64,
    alignItems: "center",
  },
  smallActionText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
  },
  metaList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  metaRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  metaLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
    flexShrink: 1,
    textAlign: "right",
  },
  permissionList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    gap: 12,
  },
  permissionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  permissionLabel: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: "500",
  },
  permissionLabelMuted: {
    color: COLORS.textMuted,
  },
  footerText: {
    textAlign: "center",
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 8,
    marginBottom: 16,
  },
});
