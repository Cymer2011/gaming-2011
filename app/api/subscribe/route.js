import { randomBytes } from "node:crypto";
import { createOrRefreshSubscription, unsubscribeByToken } from "@/lib/store";
import { validateEmail } from "@/lib/validation.mjs";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { getAppUrl, isSmtpConfigured, sendSubscriptionEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "subscribe", 10, 60 * 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  const parsed = await readJsonBody(request, 2048);
  if (!parsed.ok) return Response.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });
  const body = parsed.body;

  const email = typeof body?.email === "string" ? body.email.trim() : "";

  if (!validateEmail(email)) {
    return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  const appUrl = getAppUrl();
  if (process.env.NODE_ENV === "production" && (!isSmtpConfigured() || !appUrl)) {
    return Response.json({ error: "Newsletter email delivery is not configured." }, { status: 503 });
  }

  try {
    const unsubscribeToken = randomBytes(32).toString("hex");
    const subscription = await createOrRefreshSubscription(email.toLowerCase(), unsubscribeToken);
    if (!subscription) {
      return Response.json({ error: "You are already subscribed." }, { status: 409 });
    }
    if (isSmtpConfigured()) {
      try {
        await sendSubscriptionEmail({ email: subscription.email, unsubscribeUrl: `${appUrl}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}` });
      } catch {
        await unsubscribeByToken(unsubscribeToken).catch(() => {});
        if (process.env.NODE_ENV !== "production") console.info("Subscription email delivery failed; token and address withheld.");
        return Response.json({ error: "Subscription email could not be delivered." }, { status: 503 });
      }
    } else if (process.env.NODE_ENV !== "production") {
      console.info("Newsletter subscription saved; SMTP is not configured, token and address withheld.");
    }
  } catch {
    return Response.json({ error: "Subscription could not be saved." }, { status: 500 });
  }

  return Response.json({ ok: true, message: "Thanks for subscribing!" }, { status: 201 });
}
