import { randomUUID } from "node:crypto";
import { Pool } from "pg";

let pool;

export function getPool() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    const error = new Error("DATABASE_URL is not configured.");
    error.code = "DATABASE_NOT_CONFIGURED";
    throw error;
  }
  if (!pool) {
    pool = new Pool({ connectionString, max: Number(process.env.PG_POOL_MAX) || 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 8_000, application_name: "gaming-studio" });
  }
  return pool;
}

export function dbQuery(text, params = []) {
  return getPool().query(text, params);
}

const iso = (value) => value instanceof Date ? value.toISOString() : value || null;

export function mapUser(row) {
  if (!row) return null;
  return { id: row.id, email: row.email, passwordHash: row.password_hash, name: row.name, avatar: row.avatar, preferredPlatform: row.preferred_platform, preferredLanguage: row.preferred_language, role: row.role, authVersion: row.auth_version, createdAt: iso(row.created_at), updatedAt: iso(row.updated_at) };
}

export function mapInquiry(row) {
  if (!row) return null;
  return { id: row.id, userId: row.user_id, name: row.name, email: row.email, category: row.category, status: row.status, message: row.message, budgetRange: row.budget_range, timeline: row.timeline, adminNotes: row.admin_notes, createdAt: iso(row.created_at), updatedAt: iso(row.updated_at) };
}

export function mapReview(row) {
  if (!row) return null;
  return { id: row.id, userId: row.user_id, gameSlug: row.game_slug, rating: row.rating, comment: row.comment || "", createdAt: iso(row.created_at), updatedAt: iso(row.updated_at) };
}

export function mapUserList(row) {
  if (!row) return null;
  return { id: row.id, userId: row.user_id, gameId: row.game_id, listType: row.list_type, createdAt: iso(row.created_at), updatedAt: iso(row.updated_at) };
}

export async function findUserByEmail(email) {
  const { rows } = await dbQuery("SELECT * FROM users WHERE email = $1 LIMIT 1", [email]);
  return mapUser(rows[0]);
}

export async function findUserById(id) {
  const { rows } = await dbQuery("SELECT * FROM users WHERE id = $1 LIMIT 1", [id]);
  return mapUser(rows[0]);
}

export async function createUser(user) {
  const { rows } = await dbQuery("INSERT INTO users (id, email, password_hash, name, avatar, preferred_platform, preferred_language, role) VALUES ($1, $2, $3, $4, $5, $6, $7, 'user') RETURNING *", [user.id, user.email, user.passwordHash, user.name, user.avatar || null, user.preferredPlatform || "pc", user.preferredLanguage || "en"]);
  return mapUser(rows[0]);
}

export async function updateUserProfile(id, profile) {
  const { rows } = await dbQuery("UPDATE users SET name = $2, avatar = $3, preferred_platform = $4, preferred_language = $5, updated_at = NOW() WHERE id = $1 RETURNING *", [id, profile.name, profile.avatar, profile.preferredPlatform, profile.preferredLanguage]);
  return mapUser(rows[0]);
}

export async function listSavedGames(userId) {
  const { rows } = await dbQuery("SELECT game_id, personal_note, created_at, updated_at FROM saved_games WHERE user_id = $1 ORDER BY created_at DESC", [userId]);
  return rows.map((row) => ({ gameId: row.game_id, personalNote: row.personal_note || "", createdAt: iso(row.created_at), updatedAt: iso(row.updated_at) }));
}

export async function toggleSavedGame(userId, gameId) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const deleted = await client.query("DELETE FROM saved_games WHERE user_id = $1 AND game_id = $2 RETURNING game_id", [userId, gameId]);
    let saved = false;
    if (deleted.rowCount === 0) {
      await client.query("INSERT INTO saved_games (user_id, game_id) VALUES ($1, $2) ON CONFLICT (user_id, game_id) DO NOTHING", [userId, gameId]);
      saved = true;
    }
    await client.query("COMMIT");
    return { saved, savedGames: await listSavedGames(userId) };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function setSavedGameNote(userId, gameId, personalNote) {
  const { rows } = await dbQuery("INSERT INTO saved_games (user_id, game_id, personal_note) VALUES ($1, $2, $3) ON CONFLICT (user_id, game_id) DO UPDATE SET personal_note = EXCLUDED.personal_note, updated_at = NOW() RETURNING game_id, personal_note, created_at, updated_at", [userId, gameId, personalNote]);
  const row = rows[0];
  return { gameId: row.game_id, personalNote: row.personal_note || "", createdAt: iso(row.created_at), updatedAt: iso(row.updated_at) };
}

export async function createInquiry(inquiry) {
  const { rows } = await dbQuery("INSERT INTO inquiries (id, user_id, name, email, category, message, budget_range, timeline) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *", [inquiry.id, inquiry.userId, inquiry.name, inquiry.email, inquiry.category, inquiry.message, inquiry.budgetRange || null, inquiry.timeline || null]);
  return mapInquiry(rows[0]);
}

export async function upsertReview(userId, gameSlug, rating, comment) {
  const { rows } = await dbQuery(
    `INSERT INTO reviews (id, user_id, game_slug, rating, comment) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, game_slug) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, updated_at = NOW()
     RETURNING *`,
    [randomUUID(), userId, gameSlug, rating, comment]
  );
  return mapReview(rows[0]);
}

export async function listReviewsForGame(gameSlug) {
  const { rows } = await dbQuery("SELECT * FROM reviews WHERE game_slug = $1 ORDER BY created_at DESC", [gameSlug]);
  return rows.map(mapReview);
}

export async function getUserReviewForGame(userId, gameSlug) {
  const { rows } = await dbQuery("SELECT * FROM reviews WHERE user_id = $1 AND game_slug = $2 LIMIT 1", [userId, gameSlug]);
  return mapReview(rows[0]);
}

export async function deleteReview(reviewId, userId) {
  const { rowCount } = await dbQuery("DELETE FROM reviews WHERE id = $1 AND user_id = $2", [reviewId, userId]);
  return rowCount > 0;
}

export async function deleteReviewByAdmin(reviewId) {
  const { rowCount } = await dbQuery("DELETE FROM reviews WHERE id = $1", [reviewId]);
  return rowCount > 0;
}

export async function getAverageRating(gameSlug) {
  const { rows } = await dbQuery("SELECT AVG(rating)::numeric(2,1) as avg_rating, COUNT(*) as review_count FROM reviews WHERE game_slug = $1", [gameSlug]);
  const row = rows[0];
  return { averageRating: row.avg_rating ? Number(row.avg_rating) : null, reviewCount: Number(row.review_count) };
}

export async function upsertUserList(userId, gameId, listType) {
  const { rows } = await dbQuery(
    `INSERT INTO user_lists (id, user_id, game_id, list_type) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, game_id, list_type) DO UPDATE SET updated_at = NOW()
     RETURNING *`,
    [randomUUID(), userId, gameId, listType]
  );
  return mapUserList(rows[0]);
}

export async function removeFromUserList(userId, gameId, listType) {
  const { rowCount } = await dbQuery("DELETE FROM user_lists WHERE user_id = $1 AND game_id = $2 AND list_type = $3", [userId, gameId, listType]);
  return rowCount > 0;
}

export async function listUserLists(userId) {
  const { rows } = await dbQuery("SELECT * FROM user_lists WHERE user_id = $1 ORDER BY created_at DESC", [userId]);
  return rows.map(mapUserList);
}

export async function getUserListItem(userId, gameId, listType) {
  const { rows } = await dbQuery("SELECT * FROM user_lists WHERE user_id = $1 AND game_id = $2 AND list_type = $3 LIMIT 1", [userId, gameId, listType]);
  return mapUserList(rows[0]);
}

export async function listUserInquiries(userId) {
  const { rows } = await dbQuery("SELECT * FROM inquiries WHERE user_id = $1 ORDER BY created_at DESC", [userId]);
  return rows.map(mapInquiry);
}

export async function listAdminInquiries() {
  const { rows } = await dbQuery("SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 500");
  return rows.map(mapInquiry);
}

export async function updateInquiryByAdmin(id, status, adminNotes) {
  const { rows } = await dbQuery("UPDATE inquiries SET status = $2, admin_notes = $3, updated_at = NOW() WHERE id = $1 RETURNING *", [id, status, adminNotes]);
  return mapInquiry(rows[0]);
}

export async function createOrRefreshSubscription(email, unsubscribeToken) {
  const { rows } = await dbQuery("INSERT INTO subscriptions (id, email, unsubscribe_token) VALUES ($1, $2, $3) ON CONFLICT (email) DO UPDATE SET unsubscribe_token = EXCLUDED.unsubscribe_token, unsubscribed_at = NULL, subscribed_at = NOW() WHERE subscriptions.unsubscribed_at IS NOT NULL RETURNING id, email", [randomUUID(), email, unsubscribeToken]);
  return rows[0] || null;
}

export async function unsubscribeByToken(token) {
  const { rowCount } = await dbQuery("UPDATE subscriptions SET unsubscribed_at = NOW() WHERE unsubscribe_token = $1 AND unsubscribed_at IS NULL", [token]);
  return rowCount > 0;
}

export async function createPasswordResetToken(userId, tokenHash, expiresAt) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL", [userId]);
    await client.query("INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)", [randomUUID(), userId, tokenHash, expiresAt]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function invalidatePasswordResetToken(tokenHash) {
  await dbQuery("UPDATE password_reset_tokens SET used_at = NOW() WHERE token_hash = $1 AND used_at IS NULL", [tokenHash]);
}

export async function resetPasswordWithToken(tokenHash, passwordHash) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT id, user_id FROM password_reset_tokens WHERE token_hash = $1 AND expires_at > NOW() AND used_at IS NULL FOR UPDATE", [tokenHash]);
    const token = rows[0];
    if (!token) {
      await client.query("ROLLBACK");
      return false;
    }
    await client.query("UPDATE users SET password_hash = $2, auth_version = auth_version + 1, updated_at = NOW() WHERE id = $1", [token.user_id, passwordHash]);
    await client.query("UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1", [token.id]);
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
