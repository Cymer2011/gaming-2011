import { getAccountForRequest } from "@/lib/account";
import { GAME_CONCEPTS } from "@/lib/catalog";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { listSavedGames, setSavedGameNote, toggleSavedGame } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const rate = checkRateLimit(request, "saved-games-read", 90, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  try {
    const account = await getAccountForRequest(request);
    if (!account) return Response.json({ error: "Authentication required." }, { status: 401 });
    const validIds = new Set(GAME_CONCEPTS.map((game) => game.id));
    const savedGames = (await listSavedGames(account.user.id)).filter((saved) => validIds.has(saved.gameId));
    return Response.json({ savedGames, savedGameIds: savedGames.map((saved) => saved.gameId) });
  } catch {
    return Response.json({ error: "Saved games are unavailable right now." }, { status: 500 });
  }
}

export async function POST(request) {
  const rate = checkRateLimit(request, "saved-games-write", 40, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) return Response.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });
  const gameId = parsed.body?.gameId;
  if (typeof gameId !== "string" || !GAME_CONCEPTS.some((game) => game.id === gameId)) {
    return Response.json({ error: "Choose a valid game concept." }, { status: 400 });
  }

  try {
    const account = await getAccountForRequest(request);
    if (!account) return Response.json({ error: "Authentication required." }, { status: 401 });
    const result = await toggleSavedGame(account.user.id, gameId);
    return Response.json({ ...result, savedGameIds: result.savedGames.map((saved) => saved.gameId) });
  } catch {
    return Response.json({ error: "Saved games could not be updated right now." }, { status: 500 });
  }
}

export async function PUT(request) {
  const rate = checkRateLimit(request, "saved-games-note", 40, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  const parsed = await readJsonBody(request, 2048);
  if (!parsed.ok) return Response.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });
  const { gameId, personalNote } = parsed.body || {};
  if (typeof gameId !== "string" || !GAME_CONCEPTS.some((game) => game.id === gameId) || typeof personalNote !== "string" || personalNote.trim().length > 500) {
    return Response.json({ error: "Choose a valid concept and a note under 500 characters." }, { status: 400 });
  }
  try {
    const account = await getAccountForRequest(request);
    if (!account) return Response.json({ error: "Authentication required." }, { status: 401 });
    const savedGame = await setSavedGameNote(account.user.id, gameId, personalNote.trim());
    return Response.json({ ok: true, savedGame });
  } catch {
    return Response.json({ error: "Saved game note could not be updated right now." }, { status: 500 });
  }
}
