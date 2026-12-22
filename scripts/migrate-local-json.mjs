import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import pg from "pg";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error("Local data migration failed: DATABASE_URL is not configured.");
  process.exit(1);
}

const storePath = fileURLToPath(new URL("../data/store.json", import.meta.url));
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validCategories = new Set(["playtest", "co-dev", "publishing", "art"]);
const validStatuses = new Set(["new", "reviewing", "scheduled", "closed"]);
const mapStatus = (value) => value === "received" ? "new" : validStatuses.has(value) ? value : "new";
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 8_000, application_name: "gaming-studio-data-migration" });

try {
  const data = JSON.parse(await readFile(storePath, "utf8"));
  const client = await pool.connect();
  let userCount = 0;
  let savedCount = 0;
  let inquiryCount = 0;
  let subscriptionCount = 0;
  const userIds = new Map();
  const userIdsByEmail = new Map();
  try {
    await client.query("BEGIN");
    for (const user of Array.isArray(data.users) ? data.users : []) {
      if (!user.email || typeof user.passwordHash !== "string" || !/^\$2[aby]\$/.test(user.passwordHash)) continue;
      const id = UUID_PATTERN.test(user.id || "") ? user.id : randomUUID();
      const email = String(user.email).trim().toLowerCase();
      const insertedUser = await client.query(
        `INSERT INTO users (id, email, password_hash, name, avatar, preferred_platform, preferred_language)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING RETURNING id`,
        [id, email, user.passwordHash, String(user.name || "Player").slice(0, 60), user.avatar || null, ["pc", "mobile", "webgl", "console"].includes(user.preferredPlatform) ? user.preferredPlatform : "pc", ["en", "az", "ru"].includes(user.preferredLanguage) ? user.preferredLanguage : "en"]
      );
      const actualUserId = insertedUser.rows[0]?.id || (await client.query("SELECT id FROM users WHERE email = $1", [email])).rows[0]?.id;
      if (!actualUserId) continue;
      userIds.set(user.id, actualUserId);
      userIdsByEmail.set(email, actualUserId);
      userCount++;
      for (const gameId of Array.isArray(user.savedGameIds) ? user.savedGameIds : []) {
        if (typeof gameId !== "string") continue;
        await client.query("INSERT INTO saved_games (user_id, game_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [id, gameId]);
        savedCount++;
      }
    }
    for (const inquiry of Array.isArray(data.contacts) ? data.contacts : []) {
      if (!inquiry.name || !inquiry.email || !inquiry.message) continue;
      const oldCategory = inquiry.inquiryType === "playtest" ? "playtest" : "co-dev";
      const category = validCategories.has(inquiry.category) ? inquiry.category : oldCategory;
      const id = UUID_PATTERN.test(inquiry.id || "") ? inquiry.id : randomUUID();
      const userId = userIds.get(inquiry.userId) || userIdsByEmail.get(String(inquiry.email).trim().toLowerCase()) || null;
      await client.query(
        `INSERT INTO inquiries (id, user_id, name, email, category, status, message, budget_range, timeline)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING`,
        [id, userId, String(inquiry.name).slice(0, 80), String(inquiry.email).trim().toLowerCase(), category, mapStatus(inquiry.status), String(inquiry.message).slice(0, 5000), inquiry.budgetRange || null, inquiry.timeline || null]
      );
      inquiryCount++;
    }
    for (const subscriber of Array.isArray(data.subscribers) ? data.subscribers : []) {
      if (!subscriber.email) continue;
      await client.query(
        "INSERT INTO subscriptions (id, email, unsubscribe_token) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING",
        [randomUUID(), String(subscriber.email).trim().toLowerCase(), randomBytes(32).toString("hex")]
      );
      subscriptionCount++;
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  console.log(`Local import complete. Users: ${userCount}; saved concepts: ${savedCount}; inquiries: ${inquiryCount}; subscriptions: ${subscriptionCount}.`);
} catch {
  console.error("Local data migration failed. Check that schema setup ran and local data is valid.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
