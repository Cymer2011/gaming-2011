import { NextResponse } from "next/server";
import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { dbQuery } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const rate = checkRateLimit(request, "admin-stats", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  try {
    const account = await getAccountForRequest(request);
    if (!account || !isAdminUser(account.user)) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const [usersRes, savedRes, reviewsRes, inquiriesRes] = await Promise.all([
      dbQuery("SELECT COUNT(*)::int AS count FROM users"),
      dbQuery("SELECT COUNT(*)::int AS count FROM saved_games"),
      dbQuery("SELECT COUNT(*)::int AS count FROM reviews"),
      dbQuery("SELECT COUNT(*)::int AS count FROM inquiries"),
    ]);

    return NextResponse.json({
      stats: {
        totalUsers: usersRes.rows[0].count,
        savedGamesCount: savedRes.rows[0].count,
        totalReviews: reviewsRes.rows[0].count,
        totalInquiries: inquiriesRes.rows[0].count,
      },
    });
  } catch {
    return NextResponse.json({ error: "Stats are unavailable right now." }, { status: 500 });
  }
}
