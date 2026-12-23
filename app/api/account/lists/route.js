import { NextResponse } from "next/server";
import { getAccountForRequest } from "@/lib/account";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { upsertUserList, removeFromUserList, listUserLists } from "@/lib/store";
import { GAME_CONCEPTS } from "@/lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const rate = checkRateLimit(request, "user-lists-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  try {
    const account = await getAccountForRequest(request);
    if (!account) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const lists = await listUserLists(account.user.id);
    return NextResponse.json({ lists });
  } catch {
    return NextResponse.json({ error: "Lists are unavailable right now." }, { status: 500 });
  }
}

export async function POST(request) {
  const rate = checkRateLimit(request, "user-lists-write", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });

  const { gameId, listType } = parsed.body || {};
  if (typeof gameId !== "string" || !GAME_CONCEPTS.some((g) => g.id === gameId)) {
    return NextResponse.json({ error: "Invalid game ID." }, { status: 400 });
  }
  if (!["played", "wishlist", "favorites"].includes(listType)) {
    return NextResponse.json({ error: "Invalid list type." }, { status: 400 });
  }

  try {
    const account = await getAccountForRequest(request);
    if (!account) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const item = await upsertUserList(account.user.id, gameId, listType);
    return NextResponse.json({ ok: true, item });
  } catch {
    return NextResponse.json({ error: "Could not update list right now." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const rate = checkRateLimit(request, "user-lists-delete", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });

  const { gameId, listType } = parsed.body || {};
  if (typeof gameId !== "string" || !["played", "wishlist", "favorites"].includes(listType)) {
    return NextResponse.json({ error: "Invalid game ID or list type." }, { status: 400 });
  }

  try {
    const account = await getAccountForRequest(request);
    if (!account) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    await removeFromUserList(account.user.id, gameId, listType);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update list right now." }, { status: 500 });
  }
}
