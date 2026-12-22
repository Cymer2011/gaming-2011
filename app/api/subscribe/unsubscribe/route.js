import { unsubscribeByToken } from "@/lib/store";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "newsletter-unsubscribe", 20, 60 * 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) return Response.json({ error: "Invalid request." }, { status: parsed.status });
  const token = parsed.body?.token;
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) return Response.json({ error: "Invalid unsubscribe link." }, { status: 400 });
  try {
    const unsubscribed = await unsubscribeByToken(token);
    return Response.json({ ok: true, unsubscribed });
  } catch {
    return Response.json({ error: "Unsubscribe is unavailable right now." }, { status: 500 });
  }
}
