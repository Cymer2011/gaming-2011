import { NextResponse } from "next/server";
import { getAccountForRequest, toPublicUser } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const rate = checkRateLimit(request, "auth-me", 120, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  try {
    const account = await getAccountForRequest(request);
    if (!account) return NextResponse.json({ user: null }, { status: 401 });

    return NextResponse.json({ user: toPublicUser(account.user) });
  } catch {
    return NextResponse.json({ error: "Authentication service is unavailable right now." }, { status: 503 });
  }
}
