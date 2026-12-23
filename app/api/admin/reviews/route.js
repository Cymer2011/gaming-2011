import { NextResponse } from "next/server";
import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { listReviewsForGame, getAverageRating } from "@/lib/store";
import { GAME_CONCEPTS } from "@/lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const rate = checkRateLimit(request, "admin-reviews-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  try {
    const account = await getAccountForRequest(request);
    if (!account || !isAdminUser(account.user)) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const allReviews = [];
    for (const game of GAME_CONCEPTS) {
      const reviews = await listReviewsForGame(game.id);
      allReviews.push(...reviews.map((r) => ({ ...r, gameSlug: game.id })));
    }

    return NextResponse.json({ reviews: allReviews });
  } catch {
    return NextResponse.json({ error: "Reviews are unavailable right now." }, { status: 500 });
  }
}
