import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAccountForRequest } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";
import { dbQuery } from "@/lib/store";
import { ensureCmsTables, listPlaytests, mapPlaytestRow } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const rate = checkRateLimit(request, "playtests-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const gameSlug = new URL(request.url).searchParams.get("game")?.trim() || "";
  const playtests = await listPlaytests({ includeArchived: false, gameSlug });
  return NextResponse.json({ playtests });
}

export async function POST(request) {
  const rate = checkRateLimit(request, "playtests-create", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const parsed = await readJsonBody(request, 8192);
  if (!parsed.ok) {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });
  }

  const body = parsed.body || {};
  const gameSlug = typeof body.gameSlug === "string" ? body.gameSlug.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const timestampMmss = typeof body.timestampMmss === "string" ? body.timestampMmss.trim().slice(0, 16) : "";

  if (!gameSlug) {
    return NextResponse.json({ error: "Game concept is required." }, { status: 400 });
  }
  if (title.length < 4 || title.length > 140) {
    return NextResponse.json({ error: "Title must be between 4 and 140 characters." }, { status: 400 });
  }
  if (description.length < 10 || description.length > 2000) {
    return NextResponse.json({ error: "Description must be between 10 and 2000 characters." }, { status: 400 });
  }

  try {
    await ensureCmsTables();
    const account = await getAccountForRequest(request).catch(() => null);
    const { rows } = await dbQuery(
      `INSERT INTO playtest_reports (id, user_id, game_slug, title, description, timestamp_mmss, status, archived)
       VALUES ($1, $2, $3, $4, $5, $6, 'open', FALSE)
       RETURNING *`,
      [randomUUID(), account?.user?.id || null, gameSlug, title, description, timestampMmss || null]
    );
    return NextResponse.json({ playtest: mapPlaytestRow(rows[0]) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not submit playtest report." }, { status: 500 });
  }
}
