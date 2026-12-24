import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";
import { dbQuery } from "@/lib/store";
import { ensureCmsTables, listGames, listPlaytests, mapPlaytestRow } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set(["open", "confirmed", "fixed", "dismissed"]);

async function ensureAdmin(request) {
  const account = await getAccountForRequest(request);
  if (!account) return { error: "Not authenticated.", status: 401 };
  if (!isAdminUser(account.user)) return { error: "Forbidden.", status: 403 };
  return { account };
}

export async function GET(request) {
  const rate = checkRateLimit(request, "admin-playtests-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [playtests, games] = await Promise.all([
    listPlaytests({ includeArchived: true }),
    listGames({ includeArchived: true }),
  ]);
  return NextResponse.json({ playtests, games });
}

export async function POST(request) {
  const rate = checkRateLimit(request, "admin-playtests-write", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = await readJsonBody(request, 8 * 1024 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });

  const body = parsed.body || {};
  const gameSlug = typeof body.gameSlug === "string" ? body.gameSlug.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const mediaUrl = typeof body.mediaUrl === "string" && body.mediaUrl.trim() ? body.mediaUrl.trim() : null;
  const timestampMmss = typeof body.timestampMmss === "string" && body.timestampMmss.trim() ? body.timestampMmss.trim().slice(0, 16) : null;
  const status = ALLOWED_STATUSES.has(body.status) ? body.status : "open";
  const archived = Boolean(body.archived);

  if (!gameSlug) return NextResponse.json({ error: "gameSlug is required." }, { status: 400 });
  if (!title) return NextResponse.json({ error: "title is required." }, { status: 400 });

  try {
    await ensureCmsTables();
    const { rows } = await dbQuery(
      `INSERT INTO playtest_reports (id, user_id, game_slug, title, description, media_url, timestamp_mmss, status, archived)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [randomUUID(), auth.account.user.id, gameSlug, title, description, mediaUrl, timestampMmss, status, archived]
    );
    return NextResponse.json({ playtest: mapPlaytestRow(rows[0]) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create playtest report." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const rate = checkRateLimit(request, "admin-playtests-write", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = await readJsonBody(request, 8 * 1024 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });

  const body = parsed.body || {};
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  try {
    await ensureCmsTables();
    const sets = [];
    const params = [];
    let n = 1;
    if (typeof body.gameSlug === "string" && body.gameSlug.trim()) {
      sets.push("game_slug = $" + n++);
      params.push(body.gameSlug.trim());
    }
    if (typeof body.title === "string" && body.title.trim()) {
      sets.push("title = $" + n++);
      params.push(body.title.trim());
    }
    if (typeof body.description === "string") {
      sets.push("description = $" + n++);
      params.push(body.description.trim());
    }
    if (typeof body.mediaUrl === "string") {
      sets.push("media_url = $" + n++);
      params.push(body.mediaUrl.trim() || null);
    }
    if (typeof body.timestampMmss === "string") {
      sets.push("timestamp_mmss = $" + n++);
      params.push(body.timestampMmss.trim().slice(0, 16) || null);
    }
    if (typeof body.status === "string" && ALLOWED_STATUSES.has(body.status)) {
      sets.push("status = $" + n++);
      params.push(body.status);
    }
    if (typeof body.archived === "boolean") {
      sets.push("archived = $" + n++);
      params.push(body.archived);
    }
    if (sets.length === 0) return NextResponse.json({ error: "No fields to update." }, { status: 400 });

    sets.push("updated_at = NOW()");
    params.push(id);
    const { rows } = await dbQuery(
      "UPDATE playtest_reports SET " + sets.join(", ") + " WHERE id = $" + n + " RETURNING *",
      params
    );
    if (rows.length === 0) return NextResponse.json({ error: "Playtest report not found." }, { status: 404 });
    return NextResponse.json({ playtest: mapPlaytestRow(rows[0]) });
  } catch {
    return NextResponse.json({ error: "Failed to update playtest report." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const rate = checkRateLimit(request, "admin-playtests-delete", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });

  const id = typeof parsed.body?.id === "string" ? parsed.body.id.trim() : "";
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  try {
    await ensureCmsTables();
    const res = await dbQuery("DELETE FROM playtest_reports WHERE id = $1", [id]);
    if (res.rowCount === 0) return NextResponse.json({ error: "Playtest report not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete playtest report." }, { status: 500 });
  }
}
