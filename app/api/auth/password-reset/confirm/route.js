import { createHash } from "node:crypto";
import { hashPassword } from "@/lib/auth.mjs";
import { resetPasswordWithToken } from "@/lib/store";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "password-reset-confirm", 10, 15 * 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  const parsed = await readJsonBody(request, 4096);
  if (!parsed.ok) return Response.json({ error: "Invalid request." }, { status: parsed.status });
  const { token, password } = parsed.body || {};
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token) || typeof password !== "string" || password.length < 8 || password.length > 128) {
    return Response.json({ error: "The reset link or password is invalid." }, { status: 400 });
  }
  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const updated = await resetPasswordWithToken(tokenHash, await hashPassword(password));
    if (!updated) return Response.json({ error: "The reset link has expired or was already used." }, { status: 400 });
    return Response.json({ ok: true, message: "Password updated. Sign in with the new password." });
  } catch {
    return Response.json({ error: "Password reset is unavailable right now." }, { status: 500 });
  }
}
