import { createHash, randomBytes } from "node:crypto";
import { findUserByEmail, createPasswordResetToken, invalidatePasswordResetToken } from "@/lib/store";
import { getAppUrl, isSmtpConfigured, sendPasswordResetEmail } from "@/lib/email";
import { readJsonBody } from "@/lib/request-body";
import { validateEmail } from "@/lib/validation.mjs";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const GENERIC_RESPONSE = { ok: true, message: "If an account matches that address, password reset instructions will be sent." };

export async function POST(request) {
  const rate = checkRateLimit(request, "password-reset-request", 5, 15 * 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  const parsed = await readJsonBody(request, 2048);
  if (!parsed.ok) return Response.json({ error: "Invalid request." }, { status: parsed.status });
  const email = typeof parsed.body?.email === "string" ? parsed.body.email.trim().toLowerCase() : "";
  if (!validateEmail(email)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });

  try {
    const user = await findUserByEmail(email);
    if (user && isSmtpConfigured()) {
      const appUrl = getAppUrl();
      if (!appUrl) return Response.json(GENERIC_RESPONSE);
      const token = randomBytes(32).toString("hex");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      const expiresAt = new Date(Date.now() + 30 * 60_000);
      await createPasswordResetToken(user.id, tokenHash, expiresAt);
      try {
        await sendPasswordResetEmail({ email: user.email, resetUrl: `${appUrl}/reset-password?token=${encodeURIComponent(token)}` });
      } catch {
        await invalidatePasswordResetToken(tokenHash).catch(() => {});
        if (process.env.NODE_ENV !== "production") console.info("Password reset email delivery failed; token and address withheld.");
      }
    } else if (!isSmtpConfigured() && process.env.NODE_ENV !== "production") {
      console.info("Password reset requested; SMTP is not configured, token and address withheld.");
    }
    return Response.json(GENERIC_RESPONSE);
  } catch {
    return Response.json({ error: "Password reset is unavailable right now." }, { status: 500 });
  }
}
