import { ADMIN_EMAILS, ALLOWED_DOMAIN, USER_ROLES } from "../config/env";

export function normalizeEmail(email) {
  if (typeof email !== "string") return "";
  return email.trim().toLowerCase();
}

export function extractEmailDomain(email) {
  const normalized = normalizeEmail(email);
  if (!normalized || /\s/.test(normalized)) return null;

  const parts = normalized.split("@");
  if (parts.length !== 2) return null;

  const [localPart, domainPart] = parts;
  if (!localPart || !domainPart || !domainPart.includes(".")) return null;

  return domainPart;
}

export function isAllowedDomain(email, allowedDomain = ALLOWED_DOMAIN) {
  if (typeof allowedDomain !== "string" || !allowedDomain.trim()) {
    return false;
  }
  const domain = extractEmailDomain(email);
  if (!domain) return false;

  return domain === allowedDomain.trim().toLowerCase();
}

export function resolveUserRole(
  email,
  existingRole = null,
  adminAllowlist = ADMIN_EMAILS
) {
  const normalized = normalizeEmail(email);
  if (normalized && adminAllowlist.includes(normalized)) {
    return USER_ROLES.ADMIN;
  }

  if (
    existingRole === USER_ROLES.ADMIN ||
    existingRole === USER_ROLES.USER
  ) {
    return existingRole;
  }

  return USER_ROLES.USER;
}

function decodeBase64Url(segment) {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4;
  const padded =
    padding === 0 ? normalized : normalized + "=".repeat(4 - padding);

  if (typeof globalThis.atob === "function") {
    const binary = globalThis.atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder().decode(bytes);
    }
    return binary;
  }

  if (typeof Buffer !== "undefined") {
    return Buffer.from(padded, "base64").toString("utf8");
  }

  throw new Error("No base64 decoder available in this runtime");
}

/**
 * Parses the payload claims of an OAuth JWT id_token without verifying
 * its signature. Used strictly as an early pre-check before Firebase
 * performs cryptographic verification in signInWithCredential.
 */
export function decodeJwtPayload(token) {
  if (typeof token !== "string") return null;
  const segments = token.split(".");
  if (segments.length !== 3) return null;

  try {
    const json = decodeBase64Url(segments[1]);
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function getInitials(displayName, email = "") {
  const source = (displayName || "").trim();
  if (source) {
    const tokens = source.split(/\s+/).filter(Boolean);
    if (tokens.length >= 2) {
      return (tokens[0][0] + tokens[tokens.length - 1][0]).toUpperCase();
    }
    return tokens[0].slice(0, 2).toUpperCase();
  }

  const localPart = normalizeEmail(email).split("@")[0] || "HB";
  return localPart.slice(0, 2).toUpperCase();
}

export function formatTimestamp(value) {
  if (!value) return "Just now";

  let dateObj = null;
  if (typeof value?.toDate === "function") {
    dateObj = value.toDate();
  } else if (value instanceof Date) {
    dateObj = value;
  } else if (typeof value === "string" || typeof value === "number") {
    dateObj = new Date(value);
  }

  if (!dateObj || Number.isNaN(dateObj.getTime())) {
    return "Just now";
  }

  return dateObj.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
