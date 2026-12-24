import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";
import { dbQuery } from "@/lib/store";
import { ensureCmsTables, listDevlogs, listGames, mapDevlogRow } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function ensureAdmin(request) {
  const account = await getAccountForRequest(request);
  if (!account) return { error: "Not authenticated.", status: 401 };
  if (!isAdminUser(account.user)) return { error: "Forbidden.", status: 403 };
  return { account };
}

function normalizeChanges(changes) {
  if (Array.isArray(changes)) {
    return changes
      .map((item) => {
        if (typeof item === "string") {
          const text = item.trim();
          return text ? { type: "improved", text } : null;
        }
        if (item && typeof item === "object" && typeof item.text === "string" && item.text.trim()) {
          const type = ["added", "improved", "fixed"].includes(item.type) ? item.type : "improved";
          return { type, text: item.text.trim() };
        }
        return null;
      })
      .filter(Boolean);
  }
  return [];
}

export async function GET(request) {
  const rate = checkRateLimit(request, "admin-devlogs-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [devlogs, games] = await Promise.all([
    listDevlogs({ includeArchived: true }),
    listGames({ includeArchived: true }),
  ]);
  return NextResponse.json({ devlogs, games });
}

export async function POST(request) {
  const rate = checkRateLimit(request, "admin-devlogs-write", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = await readJsonBody(request, 8 * 1024 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });

  const body = parsed.body || {};
  const gameSlug = typeof body.gameSlug === "string" ? body.gameSlug.trim() : "";
  const version = typeof body.version === "string" ? body.version.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  const mediaUrl = typeof body.mediaUrl === "string" && body.mediaUrl.trim() ? body.mediaUrl.trim() : null;
  const archived = Boolean(body.archived);
  const changes = normalizeChanges(body.changes);

  if (!gameSlug) return NextResponse.json({ error: "gameSlug is required." }, { status: 400 });
  if (!version) return NextResponse.json({ error: "version is required." }, { status: 400 });
  if (!title) return NextResponse.json({ error: "title is required." }, { status: 400 });

  try {
    await ensureCmsTables();
    const { rows } = await dbQuery(
      `INSERT INTO devlogs (id, game_slug, version, title, summary, changes_json, media_url, archived, published_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, NOW())
       RETURNING *`,
      [randomUUID(), gameSlug, version, title, summary, JSON.stringify(changes), mediaUrl, archived]
    );
    return NextResponse.json({ devlog: mapDevlogRow(rows[0]) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create devlog." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const rate = checkRateLimit(request, "admin-devlogs-write", 20, 60_000);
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
    if (typeof body.version === "string" && body.version.trim()) {
      sets.push("version = $" + n++);
      params.push(body.version.trim());
    }
    if (typeof body.title === "string" && body.title.trim()) {
      sets.push("title = $" + n++);
      params.push(body.title.trim());
    }
    if (typeof body.summary === "string") {
      sets.push("summary = $" + n++);
      params.push(body.summary.trim());
    }
    if (Array.isArray(body.changes)) {
      sets.push(`changes_json = $${n++}::jsonb`);
      params.push(JSON.stringify(normalizeChanges(body.changes)));
    }
    if (typeof body.mediaUrl === "string") {
      sets.push("media_url = $" + n++);
      params.push(body.mediaUrl.trim() || null);
    }
    if (typeof body.archived === "boolean") {
      sets.push("archived = $" + n++);
      params.push(body.archived);
    }
    if (sets.length === 0) return NextResponse.json({ error: "No fields to update." }, { status: 400 });

    sets.push("updated_at = NOW()");
    params.push(id);
    const { rows } = await dbQuery(
      "UPDATE devlogs SET " + sets.join(", ") + " WHERE id = $" + n + " RETURNING *",
      params
    );
    if (rows.length === 0) return NextResponse.json({ error: "Devlog not found." }, { status: 404 });
    return NextResponse.json({ devlog: mapDevlogRow(rows[0]) });
  } catch {
    return NextResponse.json({ error: "Failed to update devlog." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const rate = checkRateLimit(request, "admin-devlogs-delete", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });

  const id = typeof parsed.body?.id === "string" ? parsed.body.id.trim() : "";
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  try {
    await ensureCmsTables();
    const res = await dbQuery("DELETE FROM devlogs WHERE id = $1", [id]);
    if (res.rowCount === 0) return NextResponse.json({ error: "Devlog not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete devlog." }, { status: 500 });
  }
}
