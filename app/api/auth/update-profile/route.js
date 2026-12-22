import { NextResponse } from "next/server";
import { getAccountForRequest, PREFERRED_LANGUAGES, PREFERRED_PLATFORMS, toPublicUser } from "@/lib/account";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { signToken, setAuthCookie } from "@/lib/auth.mjs";
import { updateUserProfile } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "profile-update", 20, 60 * 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  try {
    const account = await getAccountForRequest(request);
    if (!account) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const parsed = await readJsonBody(request, 8192);
    if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });
    const body = parsed.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid profile details." }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 60) {
      return NextResponse.json({ error: "Display name must contain 2 to 60 characters." }, { status: 400 });
    }

    let avatar = account.user.avatar || null;
    if (body.avatar !== undefined) {
      if (body.avatar === null || (typeof body.avatar === "string" && !body.avatar.trim())) {
        avatar = null;
      } else if (typeof body.avatar === "string" && body.avatar.trim().length <= 2048) {
        try {
          const url = new URL(body.avatar.trim());
          if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("invalid_protocol");
          avatar = url.toString();
        } catch {
          return NextResponse.json({ error: "Avatar must be a valid HTTP or HTTPS URL." }, { status: 400 });
        }
      } else {
        return NextResponse.json({ error: "Avatar URL is too long or invalid." }, { status: 400 });
      }
    }

    const preferredPlatform = body.preferredPlatform ?? account.user.preferredPlatform ?? "pc";
    const preferredLanguage = body.preferredLanguage ?? account.user.preferredLanguage ?? "en";
    if (!PREFERRED_PLATFORMS.includes(preferredPlatform) || !PREFERRED_LANGUAGES.includes(preferredLanguage)) {
      return NextResponse.json({ error: "Choose a valid preferred platform and language." }, { status: 400 });
    }

    account.user = await updateUserProfile(account.user.id, { name, avatar, preferredPlatform, preferredLanguage });

    const response = NextResponse.json({ ok: true, message: "Profile updated.", user: toPublicUser(account.user) });
    setAuthCookie(response, signToken({ id: account.user.id, ver: account.user.authVersion || 0 }));
    return response;
  } catch {
    return NextResponse.json({ error: "Profile could not be updated right now." }, { status: 500 });
  }
}
