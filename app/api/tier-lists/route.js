import { randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";
import { dbQuery } from "@/lib/store";
import { ensureCmsTables, listPublicTierLists, mapTierListRow } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TIER_KEYS = ["S", "A", "B", "C", "D"];

function sanitizeTiers(input) {
  const clean = { S: [], A: [], B: [], C: [], D: [] };
  const seen = new Set();
  for (const tier of TIER_KEYS) {
    const arr = Array.isArray(input?.[tier]) ? input[tier] : [];
    for (const rawSlug of arr) {
      if (typeof rawSlug !== "string") continue;
      const slug = rawSlug.trim().slice(0, 64);
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      clean[tier].push(slug);
    }
  }
  return clean;
}

export async function GET(request) {
  const rate = checkRateLimit(request, "tier-lists-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const account = await getAccountForRequest(request).catch(() => null);
  const tierLists = await listPublicTierLists(account?.user?.id || null);
  return NextResponse.json({ tierLists });
}

export async function POST(request) {
  const rate = checkRateLimit(request, "tier-lists-write", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const account = await getAccountForRequest(request);
  if (!account) {
    return NextResponse.json({ error: "Sign in to publish tier lists." }, { status: 401 });
  }

  const parsed = await readJsonBody(request, 8192);
  if (!parsed.ok) {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });
  }

  const body = parsed.body || {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 2 || title.length > 80) {
    return NextResponse.json({ error: "Title must be between 2 and 80 characters." }, { status: 400 });
  }

  const tiers = sanitizeTiers(body.tiers);
  const isPublic = Boolean(body.isPublic);
  const baseSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32) || "tier-list";
  const shareSlug = `${baseSlug}-${randomBytes(3).toString("hex")}`;

  try {
    await ensureCmsTables();
    const { rows } = await dbQuery(
      `INSERT INTO tier_lists (id, user_id, share_slug, title, tiers_json, is_public)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6)
       RETURNING *`,
      [randomUUID(), account.user.id, shareSlug, title, JSON.stringify(tiers), isPublic]
    );
    const created = mapTierListRow({
      ...rows[0],
      author_name: account.user.name || account.user.email.split("@")[0],
    });
    return NextResponse.json({ tierList: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save tier list." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const rate = checkRateLimit(request, "tier-lists-delete", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const account = await getAccountForRequest(request);
  if (!account) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: parsed.status });
  }

  const id = typeof parsed.body?.id === "string" ? parsed.body.id.trim() : "";
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  try {
    await ensureCmsTables();
    const admin = isAdminUser(account.user);
    const result = admin
      ? await dbQuery("DELETE FROM tier_lists WHERE id = $1", [id])
      : await dbQuery("DELETE FROM tier_lists WHERE id = $1 AND user_id = $2", [id, account.user.id]);
    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Tier list not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete tier list." }, { status: 500 });
  }
}
