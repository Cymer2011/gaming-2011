import { NextResponse } from "next/server";
import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { upsertReview, deleteReview, deleteReviewByAdmin } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "reviews-write", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const parsed = await readJsonBody(request, 4096);
  if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });

  const body = parsed.body;
  const { gameSlug, rating, comment } = body || {};

  if (typeof gameSlug !== "string" || gameSlug.trim().length === 0) {
    return NextResponse.json({ error: "Game slug is required." }, { status: 400 });
  }
  if (typeof rating !== "number" || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Rating must be between 1 and 5." }, { status: 400 });
  }
  if (typeof comment !== "string" || comment.trim().length < 5 || comment.trim().length > 1000) {
    return NextResponse.json({ error: "Comment must be between 5 and 1000 characters." }, { status: 400 });
  }

  try {
    const account = await getAccountForRequest(request);
    if (!account) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const review = await upsertReview(account.user.id, gameSlug.trim(), rating, comment.trim());
    return NextResponse.json({ ok: true, review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Review could not be saved right now." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const rate = checkRateLimit(request, "reviews-delete", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const parsed = await readJsonBody(request, 1024);
  if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });

  const { reviewId } = parsed.body || {};
  if (typeof reviewId !== "string") {
    return NextResponse.json({ error: "Review ID is required." }, { status: 400 });
  }

  try {
    const account = await getAccountForRequest(request);
    if (!account) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    if (!isAdminUser(account.user)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

    const deleted = await deleteReviewByAdmin(reviewId);
    if (!deleted) return NextResponse.json({ error: "Review not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Review could not be deleted right now." }, { status: 500 });
  }
}
