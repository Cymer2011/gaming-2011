import { NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/store";
import { validateLogin } from "@/lib/validation.mjs";
import { comparePassword, signToken, setAuthCookie } from "@/lib/auth.mjs";
import { toPublicUser } from "@/lib/account";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { getDatabaseFailure, logServerError } from "@/lib/server-errors.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "auth-login", 10, 15 * 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  try {
    const parsed = await readJsonBody(request, 4096);
    if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });
    const body = parsed.body;

    const errors = validateLogin(body);
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ error: "Please check the form.", fields: errors }, { status: 400 });
    }

    const user = await findUserByEmail(body.email.trim().toLowerCase());
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const valid = await comparePassword(body.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = signToken({ id: user.id, ver: user.authVersion || 0 });

    const response = NextResponse.json({
      ok: true,
      message: "Signed in.",
      user: toPublicUser(user),
    });
    setAuthCookie(response, token);

    return response;
  } catch (error) {
    logServerError("auth.login", error);
    const databaseFailure = getDatabaseFailure(error);
    if (databaseFailure) return NextResponse.json(databaseFailure, { status: databaseFailure.status });
    return NextResponse.json({ error: "Sign in is unavailable right now." }, { status: 500 });
  }
}
