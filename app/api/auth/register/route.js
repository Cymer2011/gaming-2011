import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createUser } from "@/lib/store";
import { validateRegister } from "@/lib/validation.mjs";
import { hashPassword, setAuthCookie, signToken } from "@/lib/auth.mjs";
import { PREFERRED_LANGUAGES, toPublicUser } from "@/lib/account";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { getDatabaseFailure, logServerError } from "@/lib/server-errors.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "auth-register", 5, 60 * 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  try {
    const parsed = await readJsonBody(request, 4096);
    if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });
    const body = parsed.body;

    const errors = validateRegister(body);
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ error: "Please check the form.", fields: errors }, { status: 400 });
    }

    const passwordHash = await hashPassword(body.password);

    let user;
    try {
      user = await createUser({
      id: randomUUID(),
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      passwordHash,
      avatar: null,
      preferredPlatform: "pc",
      preferredLanguage: PREFERRED_LANGUAGES.includes(body.preferredLanguage) ? body.preferredLanguage : "en",
      });
    } catch (error) {
      if (error?.code === "23505") return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
      throw error;
    }

    const token = signToken({ id: user.id, ver: user.authVersion || 0 });
    const response = NextResponse.json({
      ok: true,
      message: "Account created.",
      user: toPublicUser(user),
    }, { status: 201 });
    setAuthCookie(response, token);
    return response;
  } catch (error) {
    logServerError("auth.register", error);
    const databaseFailure = getDatabaseFailure(error);
    if (databaseFailure) return NextResponse.json(databaseFailure, { status: databaseFailure.status });
    return NextResponse.json({ error: "Account creation is unavailable right now." }, { status: 500 });
  }
}
