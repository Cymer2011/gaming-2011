import { NextResponse } from "next/server";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { listReviewsForGame, getAverageRating } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const rate = checkRateLimit(request, "reviews-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const { slug } = params;

  try {
    const [reviews, rating] = await Promise.all([listReviewsForGame(slug), getAverageRating(slug)]);
    return NextResponse.json({ reviews, rating });
  } catch {
    return NextResponse.json({ error: "Reviews are unavailable right now." }, { status: 500 });
  }
}
