import { Platform } from "react-native";

export const COLORS = {
  background: "#F7F3EE",
  surface: "#FFFFFF",
  surfaceMuted: "#F2ECE4",
  border: "#E6DDD3",
  borderStrong: "#D3C6B8",

  textPrimary: "#1D1916",
  textSecondary: "#615850",
  textMuted: "#8C8278",

  accent: "#9A5236",
  accentHover: "#7F4129",
  accentSoft: "#F5EAE4",

  success: "#256445",
  successSoft: "#EAF4EE",
  successBorder: "#BFE0CE",

  error: "#B42318",
  errorSoft: "#FEF3F2",
  errorBorder: "#FECDCA",

  warning: "#93540B",
  warningSoft: "#FFFBEB",
  warningBorder: "#FDE68A",

  adminBadgeBg: "#EFE7DF",
  adminBadgeText: "#6E3A23",
  userBadgeBg: "#EDF3F0",
  userBadgeText: "#256445",
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
};

export const SHADOWS = Platform.select({
  web: {
    card: {
      boxShadow: "0 1px 3px rgba(29, 25, 22, 0.05), 0 8px 24px rgba(29, 25, 22, 0.04)",
    },
    button: {
      boxShadow: "0 1px 2px rgba(29, 25, 22, 0.06)",
    },
  },
  default: {
    card: {
      shadowColor: "#1D1916",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 3,
    },
    button: {
      shadowColor: "#1D1916",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
      elevation: 2,
    },
  },
});
