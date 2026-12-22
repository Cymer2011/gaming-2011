import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth.mjs";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "auth-logout", 30, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  try {
    const response = NextResponse.json({ ok: true, message: "Signed out." });
    clearAuthCookie(response);
    return response;
  } catch {
    return NextResponse.json({ error: "Sign out is unavailable right now." }, { status: 500 });
  }
}
