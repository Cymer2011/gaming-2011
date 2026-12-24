import { NextResponse } from "next/server";
import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";
import { dbQuery } from "@/lib/store";
import { GAME_CONCEPTS, GAME_GENRES } from "@/lib/catalog";
import { ensureCmsTables } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function ensureAdmin(request) {
  const account = await getAccountForRequest(request);
  if (!account) return { error: "Not authenticated.", status: 401 };
  if (!isAdminUser(account.user)) return { error: "Forbidden.", status: 403 };
  return { account };
}

function mapCatalog() {
  return GAME_CONCEPTS.map((g) => ({
    id: g.id,
    titleKey: g.title,
    genre: g.genre,
    platforms: g.platforms || [],
    engine: g.engine,
    image: g.image,
    archived: false,
    createdAt: null,
    updatedAt: null,
  }));
}

export async function GET(request) {
  const rate = checkRateLimit(request, "admin-games-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    await ensureCmsTables();
    const { rows } = await dbQuery(
      "SELECT id, title_key, genre, platforms, engine, image, archived, created_at, updated_at FROM game_concepts ORDER BY created_at DESC, id ASC"
    );
    let games = rows.map((r) => ({
      id: r.id,
      titleKey: r.title_key,
      genre: r.genre,
      platforms: r.platforms || [],
      engine: r.engine,
      image: r.image,
      archived: Boolean(r.archived),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
    if (games.length === 0) games = mapCatalog();
    return NextResponse.json({ games });
  } catch {
    return NextResponse.json({ games: mapCatalog() });
  }
}

export async function POST(request) {
  const rate = checkRateLimit(request, "admin-games-write", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = await readJsonBody(request, 8 * 1024 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });

  const body = parsed.body || {};
  const id = typeof body.id === "string" ? body.id.trim().toLowerCase() : "";
  const titleKey = typeof body.titleKey === "string" ? body.titleKey.trim() : "";
  const genre = GAME_GENRES.includes(body.genre) ? body.genre : "action";
  const platforms = Array.isArray(body.platforms)
    ? body.platforms.map((p) => String(p).trim().toLowerCase()).filter(Boolean)
    : [];
  const engine = typeof body.engine === "string" && body.engine.trim() ? body.engine.trim() : null;
  const image = typeof body.image === "string" && body.image.trim() ? body.image.trim() : null;
  const archived = Boolean(body.archived);

  if (!id || !/^[a-z0-9-]+$/.test(id)) {
    return NextResponse.json({ error: "id must be a lowercase slug (letters, numbers, hyphens)." }, { status: 400 });
  }
  if (!titleKey) return NextResponse.json({ error: "titleKey is required." }, { status: 400 });

  try {
    await ensureCmsTables();
    await dbQuery(
      "INSERT INTO game_concepts (id, title_key, genre, platforms, engine, image, archived) VALUES ($1,$2,$3,$4,$5,$6,$7)",
      [id, titleKey, genre, platforms, engine, image, archived]
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error?.code === "23505") {
      return NextResponse.json({ error: "A game concept with this id already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to create game concept." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const rate = checkRateLimit(request, "admin-games-write", 20, 60_000);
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
    const existing = await dbQuery("SELECT id FROM game_concepts WHERE id = $1 LIMIT 1", [id]);
    if (existing.rowCount === 0) {
      const seed = GAME_CONCEPTS.find((g) => g.id === id);
      if (seed) {
        await dbQuery(
          "INSERT INTO game_concepts (id, title_key, genre, platforms, engine, image, archived) VALUES ($1,$2,$3,$4,$5,$6,$7)",
          [
            seed.id,
            typeof body.titleKey === "string" ? body.titleKey.trim() : seed.title,
            GAME_GENRES.includes(body.genre) ? body.genre : seed.genre,
            Array.isArray(body.platforms) ? body.platforms : seed.platforms,
            typeof body.engine === "string" ? body.engine.trim() : seed.engine,
            typeof body.image === "string" ? body.image.trim() : seed.image,
            typeof body.archived === "boolean" ? body.archived : false,
          ]
        );
        return NextResponse.json({ ok: true });
      }
      return NextResponse.json({ error: "Game concept not found." }, { status: 404 });
    }

    const sets = [];
    const params = [];
    let n = 1;
    if (typeof body.titleKey === "string" && body.titleKey.trim()) {
      sets.push("title_key = $" + n++);
      params.push(body.titleKey.trim());
    }
    if (typeof body.genre === "string" && GAME_GENRES.includes(body.genre)) {
      sets.push("genre = $" + n++);
      params.push(body.genre);
    }
    if (Array.isArray(body.platforms)) {
      sets.push("platforms = $" + n++);
      params.push(body.platforms.map((p) => String(p).trim().toLowerCase()).filter(Boolean));
    }
    if (typeof body.engine === "string") {
      sets.push("engine = $" + n++);
      params.push(body.engine.trim() || null);
    }
    if (typeof body.image === "string") {
      sets.push("image = $" + n++);
      params.push(body.image.trim() || null);
    }
    if (typeof body.archived === "boolean") {
      sets.push("archived = $" + n++);
      params.push(body.archived);
    }
    if (sets.length === 0) return NextResponse.json({ error: "No fields to update." }, { status: 400 });

    sets.push("updated_at = NOW()");
    params.push(id);
    await dbQuery("UPDATE game_concepts SET " + sets.join(", ") + " WHERE id = $" + n, params);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update game concept." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const rate = checkRateLimit(request, "admin-games-delete", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const auth = await ensureAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });

  const id = typeof parsed.body?.id === "string" ? parsed.body.id.trim() : "";
  if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

  try {
    await ensureCmsTables();
    const res = await dbQuery("DELETE FROM game_concepts WHERE id = $1", [id]);
    if (res.rowCount === 0) {
      return NextResponse.json({ error: "Game concept not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete game concept." }, { status: 500 });
  }
}
