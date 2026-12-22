import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyToken } from "@/lib/auth.mjs";
import { findUserById } from "@/lib/store";
import { toPublicUser } from "@/lib/account";

export async function getCurrentUser() {
  const token = cookies().get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload?.id) return null;

  const user = await findUserById(payload.id);
  if (!user || Number(payload.ver || 0) !== Number(user.authVersion || 0)) return null;

  return toPublicUser(user);
}
