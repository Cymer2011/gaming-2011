import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import nextEnv from "@next/env";
import pg from "pg";
import { GAME_CONCEPTS } from "../lib/catalog.js";
import { SEED_CREDITS, SEED_DEVLOGS, SEED_PLAYTESTS, SEED_QA } from "../lib/cms-seed.js";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error("Database setup failed: DATABASE_URL is not configured.");
  process.exit(1);
}

const schemaPath = fileURLToPath(new URL("../db/schema.sql", import.meta.url));
const migrationsPath = fileURLToPath(new URL("../db/migrations_next_gen.sql", import.meta.url));
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 8_000, application_name: "gaming-studio-db-setup" });

try {
  const [schema, migrations] = await Promise.all([
    readFile(path.resolve(schemaPath), "utf8"),
    readFile(path.resolve(migrationsPath), "utf8"),
  ]);
  await pool.query(schema);
  await pool.query(migrations);

  for (const game of GAME_CONCEPTS) {
    await pool.query(
      `INSERT INTO game_concepts (id, title_key, genre, platforms, engine, image, archived)
       VALUES ($1, $2, $3, $4, $5, $6, FALSE)
       ON CONFLICT (id) DO NOTHING`,
      [game.id, game.title, game.genre, game.platforms || [], game.engine || null, game.image || null]
    );
  }

  const devlogCount = await pool.query("SELECT COUNT(*)::int AS count FROM devlogs");
  if (devlogCount.rows[0].count === 0) {
    for (const d of SEED_DEVLOGS) {
      await pool.query(
        `INSERT INTO devlogs (id, game_slug, version, title, summary, changes_json, media_url, archived, published_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, FALSE, $8)`,
        [d.id, d.gameSlug, d.version, d.title, d.summary, JSON.stringify(d.changes), d.mediaUrl || null, d.publishedAt]
      );
    }
  }

  const playtestCount = await pool.query("SELECT COUNT(*)::int AS count FROM playtest_reports");
  if (playtestCount.rows[0].count === 0) {
    for (const p of SEED_PLAYTESTS) {
      await pool.query(
        `INSERT INTO playtest_reports (id, user_id, game_slug, title, description, media_url, timestamp_mmss, status, archived, created_at)
         VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, FALSE, $8)`,
        [p.id, p.gameSlug, p.title, p.description, p.mediaUrl || null, p.timestampMmss || null, p.status, p.createdAt]
      );
    }
  }

  const creditsCount = await pool.query("SELECT COUNT(*)::int AS count FROM game_credits");
  if (creditsCount.rows[0].count === 0) {
    for (const c of SEED_CREDITS) {
      await pool.query(
        `INSERT INTO game_credits (id, game_slug, role, name, profile_url)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [c.id, c.gameSlug, c.role, c.name, c.profileUrl || null]
      );
    }
  }

  const qaCount = await pool.query("SELECT COUNT(*)::int AS count FROM qa_threads");
  if (qaCount.rows[0].count === 0) {
    const allowed = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
    const { rows: seedUsers } = await pool.query("SELECT id, email, role FROM users ORDER BY created_at ASC");
    const devUser = seedUsers.find((u) => u.role === "admin" || allowed.includes(u.email.toLowerCase())) || seedUsers[0];
    const askerUser = seedUsers.find((u) => u.id !== devUser?.id) || devUser;
    if (devUser && askerUser) {
      for (const q of SEED_QA) {
        await pool.query(
          `INSERT INTO qa_threads (id, game_slug, user_id, question, upvotes, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO NOTHING`,
          [q.id, q.gameSlug, askerUser.id, q.question, q.upvotes, q.createdAt]
        );
        for (const r of q.replies || []) {
          await pool.query(
            `INSERT INTO qa_replies (id, thread_id, user_id, answer, is_developer, created_at)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (id) DO NOTHING`,
            [r.id, q.id, devUser.id, r.answer, Boolean(r.isDeveloper), r.createdAt]
          );
        }
      }
    }
  }

  console.log("Database schema and seed data are ready.");
} catch (error) {
  console.error("Database setup failed:", error?.message || "Check DATABASE_URL and database permissions.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
