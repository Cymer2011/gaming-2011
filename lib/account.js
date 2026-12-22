import { getTokenFromRequest, verifyToken } from "@/lib/auth.mjs";
import { findUserById } from "@/lib/store";

export const PREFERRED_PLATFORMS = ["pc", "mobile", "webgl", "console"];
export const PREFERRED_LANGUAGES = ["en", "az", "ru"];

export async function getAccountForRequest(request) {
  const token = getTokenFromRequest(request);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload?.id) return null;
  const user = await findUserById(payload.id);
  if (!user || Number(payload.ver || 0) !== Number(user.authVersion || 0)) return null;
  return { user };
}

export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name || "",
    email: user.email,
    avatar: user.avatar || null,
    preferredPlatform: PREFERRED_PLATFORMS.includes(user.preferredPlatform) ? user.preferredPlatform : "pc",
    preferredLanguage: PREFERRED_LANGUAGES.includes(user.preferredLanguage) ? user.preferredLanguage : "en",
    createdAt: user.createdAt || null,
    isAdmin: isAdminUser(user),
  };
}

export function isAdminUser(user) {
  if (!user) return false;
  const allowedEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return user.isAdmin === true || user.role === "admin" || allowedEmails.includes(String(user.email || "").trim().toLowerCase());
}

