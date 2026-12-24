import { dbQuery } from "@/lib/store";
import { GAME_CONCEPTS } from "@/lib/catalog";
import { SEED_CREDITS, SEED_DEVLOGS, SEED_PLAYTESTS, SEED_QA, SEED_TIER_LISTS } from "@/lib/cms-seed";
import { translate } from "@/components/i18n/messages";

const catalogMap = new Map(GAME_CONCEPTS.map((g) => [g.id, g]));

const iso = (value) => (value instanceof Date ? value.toISOString() : value || null);

let schemaPromise = null;

export async function ensureCmsTables() {
  if (schemaPromise) return schemaPromise;
  schemaPromise = (async () => {
    await dbQuery(`
      CREATE TABLE IF NOT EXISTS game_concepts (
        id TEXT PRIMARY KEY,
        title_key TEXT NOT NULL,
        genre TEXT NOT NULL,
        platforms TEXT[] NOT NULL DEFAULT '{}',
        engine TEXT,
        image TEXT,
        archived BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS devlogs (
        id UUID PRIMARY KEY,
        game_slug TEXT NOT NULL,
        version TEXT NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL DEFAULT '',
        changes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        media_url TEXT,
        archived BOOLEAN NOT NULL DEFAULT FALSE,
        published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS media_url TEXT;
      ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
      CREATE TABLE IF NOT EXISTS playtest_reports (
        id UUID PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        game_slug TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        media_url TEXT,
        timestamp_mmss TEXT,
        status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','confirmed','fixed','dismissed')),
        archived BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE playtest_reports ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE;
      CREATE TABLE IF NOT EXISTS tier_lists (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        share_slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        tiers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        is_public BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS game_credits (
        id UUID PRIMARY KEY,
        game_slug TEXT NOT NULL,
        role TEXT NOT NULL,
        name TEXT NOT NULL,
        profile_url TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS qa_threads (
        id UUID PRIMARY KEY,
        game_slug TEXT NOT NULL,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        question TEXT NOT NULL,
        upvotes INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS qa_replies (
        id UUID PRIMARY KEY,
        thread_id UUID NOT NULL REFERENCES qa_threads(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        answer TEXT NOT NULL,
        is_developer BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS qa_thread_votes (
        thread_id UUID NOT NULL REFERENCES qa_threads(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (thread_id, user_id)
      );
    `);
  })().catch((err) => {
    schemaPromise = null;
    throw err;
  });
  return schemaPromise;
}

export function normalizeGameConcept(row, locale = "en") {
  const base = catalogMap.get(row.id) || null;
  const titleKey = row.title_key || row.titleKey || base?.title || row.id;
  const descriptionKey = base?.description || "";
  const buildNoteKey = base?.buildNote || "";
  const statusKey = base ? `concept.status.${base.status}` : "concept.status.prototype";
  const genre = row.genre || base?.genre || "action";
  const platforms = Array.isArray(row.platforms) && row.platforms.length ? row.platforms : base?.platforms || [];

  return {
    id: row.id,
    titleKey,
    title: translate(locale, titleKey),
    descriptionKey,
    description: descriptionKey
      ? translate(locale, descriptionKey)
      : `${translate(locale, `genre.${genre}`)} · ${row.engine || base?.engine || "Studio Engine"}`,
    genre,
    genreKey: `genre.${genre}`,
    genreLabel: translate(locale, `genre.${genre}`),
    platformIds: platforms,
    platforms: platforms.map((p) => translate(locale, `platform.${p}`)),
    status: base?.status || "prototype",
    statusKey,
    statusLabel: translate(locale, statusKey),
    engine: row.engine || base?.engine || "Custom Engine",
    buildNoteKey,
    buildNotes: buildNoteKey ? translate(locale, buildNoteKey) : "",
    image: row.image || base?.image || "/cyberpunk.jpg",
    youtubeTrailer: base?.youtubeTrailer || null,
    systemRequirements: base?.systemRequirements || {
      minimum: "OS: Windows 10, Processor: Quad-core CPU, Memory: 8 GB RAM, Graphics: GTX 1060",
      recommended: "OS: Windows 10/11, Processor: 8-core CPU, Memory: 16 GB RAM, Graphics: RTX 2060",
    },
    archived: Boolean(row.archived),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    type: "studio-concept",
  };
}

export async function listGames({ includeArchived = false, locale = "en" } = {}) {
  try {
    await ensureCmsTables();
    const { rows } = await dbQuery(
      "SELECT id, title_key, genre, platforms, engine, image, archived, created_at, updated_at FROM game_concepts ORDER BY created_at ASC, id ASC"
    );
    if (rows.length > 0) {
      const normalized = rows.map((r) => normalizeGameConcept(r, locale));
      return includeArchived ? normalized : normalized.filter((g) => !g.archived);
    }
  } catch {
    // Fall back to static catalog when DB is unavailable.
  }
  return GAME_CONCEPTS.map((g) =>
    normalizeGameConcept(
      {
        id: g.id,
        title_key: g.title,
        genre: g.genre,
        platforms: g.platforms,
        engine: g.engine,
        image: g.image,
        archived: false,
      },
      locale
    )
  );
}

export async function getGameBySlug(slug, locale = "en") {
  const games = await listGames({ includeArchived: true, locale });
  return games.find((g) => g.id === slug) || null;
}

export function mapDevlogRow(row) {
  let changes = [];
  if (Array.isArray(row.changes_json)) {
    changes = row.changes_json;
  } else if (typeof row.changes_json === "string") {
    try {
      const parsed = JSON.parse(row.changes_json);
      if (Array.isArray(parsed)) changes = parsed;
    } catch {}
  }
  return {
    id: row.id,
    gameSlug: row.game_slug,
    version: row.version,
    title: row.title,
    summary: row.summary || "",
    changes,
    mediaUrl: row.media_url || null,
    archived: Boolean(row.archived),
    publishedAt: iso(row.published_at),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export async function listDevlogs({ includeArchived = false, gameSlug = "" } = {}) {
  try {
    await ensureCmsTables();
    const conditions = [];
    const params = [];
    if (!includeArchived) conditions.push("COALESCE(archived, FALSE) = FALSE");
    if (gameSlug) {
      params.push(gameSlug);
      conditions.push(`game_slug = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await dbQuery(
      `SELECT id, game_slug, version, title, summary, changes_json, media_url, archived, published_at, created_at, updated_at
       FROM devlogs ${where}
       ORDER BY published_at DESC, created_at DESC
       LIMIT 200`,
      params
    );
    return rows.map(mapDevlogRow);
  } catch {
    return SEED_DEVLOGS.filter((d) => (!includeArchived ? !d.archived : true) && (!gameSlug || d.gameSlug === gameSlug));
  }
}

export function mapPlaytestRow(row) {
  return {
    id: row.id,
    userId: row.user_id || null,
    gameSlug: row.game_slug,
    title: row.title,
    description: row.description || "",
    mediaUrl: row.media_url || null,
    timestampMmss: row.timestamp_mmss || "",
    status: row.status || "open",
    archived: Boolean(row.archived),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export async function listPlaytests({ includeArchived = false, gameSlug = "", status = "" } = {}) {
  try {
    await ensureCmsTables();
    const conditions = [];
    const params = [];
    if (!includeArchived) conditions.push("COALESCE(archived, FALSE) = FALSE");
    if (gameSlug) {
      params.push(gameSlug);
      conditions.push(`game_slug = $${params.length}`);
    }
    if (status && ["open", "confirmed", "fixed", "dismissed"].includes(status)) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await dbQuery(
      `SELECT id, user_id, game_slug, title, description, media_url, timestamp_mmss, status, archived, created_at, updated_at
       FROM playtest_reports ${where}
       ORDER BY created_at DESC
       LIMIT 200`,
      params
    );
    return rows.map(mapPlaytestRow);
  } catch {
    return SEED_PLAYTESTS.filter(
      (p) =>
        (!includeArchived ? !p.archived : true) &&
        (!gameSlug || p.gameSlug === gameSlug) &&
        (!status || p.status === status)
    );
  }
}

export function mapTierListRow(row) {
  let tiers = { S: [], A: [], B: [], C: [], D: [] };
  if (row.tiers_json && typeof row.tiers_json === "object") {
    tiers = {
      S: Array.isArray(row.tiers_json.S) ? row.tiers_json.S : [],
      A: Array.isArray(row.tiers_json.A) ? row.tiers_json.A : [],
      B: Array.isArray(row.tiers_json.B) ? row.tiers_json.B : [],
      C: Array.isArray(row.tiers_json.C) ? row.tiers_json.C : [],
      D: Array.isArray(row.tiers_json.D) ? row.tiers_json.D : [],
    };
  }
  return {
    id: row.id,
    userId: row.user_id,
    shareSlug: row.share_slug,
    title: row.title,
    authorName: row.author_name || "Community Member",
    tiers,
    isPublic: Boolean(row.is_public),
    isSeed: false,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export async function listPublicTierLists(currentUserId = null) {
  let dbLists = [];
  try {
    await ensureCmsTables();
    const params = [];
    let where = "WHERE t.is_public = TRUE";
    if (currentUserId) {
      params.push(currentUserId);
      where = "WHERE t.is_public = TRUE OR t.user_id = $1";
    }
    const { rows } = await dbQuery(
      `SELECT t.id, t.user_id, t.share_slug, t.title, t.tiers_json, t.is_public, t.created_at, t.updated_at,
              COALESCE(NULLIF(TRIM(u.name), ''), SPLIT_PART(u.email, '@', 1), 'Community Member') AS author_name
       FROM tier_lists t
       LEFT JOIN users u ON u.id = t.user_id
       ${where}
       ORDER BY t.updated_at DESC, t.created_at DESC
       LIMIT 50`,
      params
    );
    dbLists = rows.map(mapTierListRow);
  } catch {
    dbLists = [];
  }

  const seenSlugs = new Set(dbLists.map((l) => l.shareSlug));
  const combined = [...dbLists];
  for (const seed of SEED_TIER_LISTS) {
    if (!seenSlugs.has(seed.shareSlug)) combined.push(seed);
  }
  return combined;
}

export function isAdminEmailAddress(email) {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(String(email).trim().toLowerCase());
}

export async function listGameCredits(gameSlug) {
  try {
    await ensureCmsTables();
    const { rows } = await dbQuery(
      `SELECT id, game_slug, role, name, profile_url, created_at
       FROM game_credits
       WHERE game_slug = $1
       ORDER BY created_at ASC`,
      [gameSlug]
    );
    if (rows.length > 0) {
      return rows.map((r) => ({
        id: r.id,
        gameSlug: r.game_slug,
        role: r.role,
        name: r.name,
        profileUrl: r.profile_url || null,
        createdAt: iso(r.created_at),
      }));
    }
  } catch {}
  return SEED_CREDITS.filter((c) => c.gameSlug === gameSlug);
}

export async function listGameQA(gameSlug, sort = "upvotes", currentUserId = null) {
  try {
    await ensureCmsTables();
    const orderBy = sort === "newest" ? "t.created_at DESC" : "t.upvotes DESC, t.created_at DESC";
    const { rows: threadRows } = await dbQuery(
      `SELECT t.id, t.game_slug, t.user_id, t.question, t.upvotes, t.created_at,
              COALESCE(NULLIF(TRIM(u.name), ''), SPLIT_PART(u.email, '@', 1), 'Player') AS author_name,
              u.email AS author_email, u.role AS author_role
       FROM qa_threads t
       LEFT JOIN users u ON u.id = t.user_id
       WHERE t.game_slug = $1
       ORDER BY ${orderBy}
       LIMIT 50`,
      [gameSlug]
    );

    if (threadRows.length > 0) {
      const threadIds = threadRows.map((t) => t.id);
      const { rows: replyRows } = await dbQuery(
        `SELECT r.id, r.thread_id, r.user_id, r.answer, r.is_developer, r.created_at,
                COALESCE(NULLIF(TRIM(u.name), ''), SPLIT_PART(u.email, '@', 1), 'Member') AS author_name,
                u.email AS author_email, u.role AS author_role
         FROM qa_replies r
         LEFT JOIN users u ON u.id = r.user_id
         WHERE r.thread_id = ANY($1::uuid[])
         ORDER BY r.created_at ASC`,
        [threadIds]
      );

      let votedSet = new Set();
      if (currentUserId) {
        const { rows: voteRows } = await dbQuery(
          "SELECT thread_id FROM qa_thread_votes WHERE user_id = $1 AND thread_id = ANY($2::uuid[])",
          [currentUserId, threadIds]
        );
        votedSet = new Set(voteRows.map((v) => v.thread_id));
      }

      const repliesByThread = new Map();
      for (const r of replyRows) {
        const list = repliesByThread.get(r.thread_id) || [];
        const isDev = Boolean(r.is_developer) || r.author_role === "admin" || isAdminEmailAddress(r.author_email);
        list.push({
          id: r.id,
          threadId: r.thread_id,
          answer: r.answer,
          authorName: r.author_name,
          isDeveloper: isDev,
          createdAt: iso(r.created_at),
        });
        repliesByThread.set(r.thread_id, list);
      }

      return threadRows.map((t) => ({
        id: t.id,
        gameSlug: t.game_slug,
        question: t.question,
        upvotes: Number(t.upvotes || 0),
        userHasVoted: votedSet.has(t.id),
        authorName: t.author_name,
        isDeveloper: t.author_role === "admin" || isAdminEmailAddress(t.author_email),
        createdAt: iso(t.created_at),
        replies: repliesByThread.get(t.id) || [],
      }));
    }
  } catch {}

  const fallback = SEED_QA.filter((q) => q.gameSlug === gameSlug).map((q) => ({
    ...q,
    isSeed: true,
    userHasVoted: false,
  }));
  if (sort === "newest") {
    return [...fallback].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return [...fallback].sort((a, b) => b.upvotes - a.upvotes);
}

