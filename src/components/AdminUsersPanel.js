import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { USER_ROLES } from "../config/env";
import { COLORS, RADIUS, SHADOWS } from "../constants/theme";
import { fetchUserDirectory, updateUserRole } from "../services/userService";
import { formatTimestamp } from "../utils/domain";

export default function AdminUsersPanel({ currentUid, onRoleUpdated }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingUid, setUpdatingUid] = useState(null);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchUserDirectory();
    setUsers(result.users);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const handleToggleRole = async (targetUser) => {
    if (targetUser.uid === currentUid) return;

    const nextRole =
      targetUser.role === USER_ROLES.ADMIN ? USER_ROLES.USER : USER_ROLES.ADMIN;

    setUpdatingUid(targetUser.uid);
    setError(null);
    try {
      await updateUserRole(targetUser.uid, nextRole);
      setUsers((prev) =>
        prev.map((entry) =>
          entry.uid === targetUser.uid ? { ...entry, role: nextRole } : entry
        )
      );
      if (onRoleUpdated) onRoleUpdated();
    } catch (err) {
      setError(err?.message || "Could not update user role.");
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View style={styles.iconCircle}>
            <Feather name="shield" size={16} color={COLORS.accent} />
          </View>
          <View>
            <Text style={styles.title}>Workspace Directory (Admin)</Text>
            <Text style={styles.subtitle}>
              Verified @hbplus.fit accounts stored in Firestore
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={loadDirectory}
          disabled={loading}
          activeOpacity={0.7}
        >
          <Feather name="refresh-cw" size={14} color={COLORS.textSecondary} />
          <Text style={styles.refreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.noticeBox}>
          <Feather name="info" size={15} color={COLORS.warning} />
          <Text style={styles.noticeText}>{error}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={COLORS.accent} />
          <Text style={styles.stateText}>Loading workspace members…</Text>
        </View>
      ) : users.length === 0 ? (
        <View style={styles.centerState}>
          <Text style={styles.stateText}>
            No synced user records found yet. Records appear after Firestore is
            connected.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {users.map((member, index) => {
            const isSelf = member.uid === currentUid;
            const isAdmin = member.role === USER_ROLES.ADMIN;
            const isUpdating = updatingUid === member.uid;

            return (
              <View
                key={member.uid || member.id || index}
                style={[
                  styles.row,
                  index === users.length - 1 && styles.rowLast,
                ]}
              >
                <View style={styles.memberInfo}>
                  <View style={styles.memberNameLine}>
                    <Text style={styles.memberName} numberOfLines={1}>
                      {member.displayName || member.email}
                    </Text>
                    {isSelf ? (
                      <Text style={styles.youTag}>You</Text>
                    ) : null}
                  </View>
                  <Text style={styles.memberEmail} numberOfLines={1}>
                    {member.email}
                  </Text>
                  <Text style={styles.memberMeta}>
                    {member.platform || "web"} · Last active{" "}
                    {formatTimestamp(member.lastLoginAt)}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <View
                    style={[
                      styles.rolePill,
                      isAdmin ? styles.adminPill : styles.userPill,
                    ]}
                  >
                    <Text
                      style={[
                        styles.rolePillText,
                        isAdmin ? styles.adminPillText : styles.userPillText,
                      ]}
                    >
                      {isAdmin ? "Admin" : "User"}
                    </Text>
                  </View>

                  {!isSelf ? (
                    <TouchableOpacity
                      style={styles.toggleBtn}
                      onPress={() => handleToggleRole(member)}
                      disabled={isUpdating}
                      activeOpacity={0.75}
                    >
                      {isUpdating ? (
                        <ActivityIndicator size="small" color={COLORS.accent} />
                      ) : (
                        <Text style={styles.toggleBtnText}>
                          {isAdmin ? "Set User" : "Make Admin"}
                        </Text>
                      )}
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    marginBottom: 20,
    ...SHADOWS.card,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  titleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  refreshText: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    marginBottom: 14,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.warning,
  },
  centerState: {
    paddingVertical: 20,
    alignItems: "center",
    gap: 8,
  },
  stateText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowLast: {
    borderBottomWidth: 0,
    paddingBottom: 4,
  },
  memberInfo: {
    flex: 1,
    minWidth: 200,
  },
  memberNameLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  memberName: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  youTag: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  memberEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  memberMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rolePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  adminPill: {
    backgroundColor: COLORS.adminBadgeBg,
  },
  userPill: {
    backgroundColor: COLORS.userBadgeBg,
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: "600",
  },
  adminPillText: {
    color: COLORS.adminBadgeText,
  },
  userPillText: {
    color: COLORS.userBadgeText,
  },
  toggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    minWidth: 86,
    alignItems: "center",
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
});
