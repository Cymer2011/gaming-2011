import { getAccountForRequest } from "@/lib/account";
import { ownsRecord } from "@/lib/ownership.mjs";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { listUserInquiries } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const rate = checkRateLimit(request, "inquiries-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  try {
    const account = await getAccountForRequest(request);
    if (!account) return Response.json({ error: "Authentication required." }, { status: 401 });
    const inquiries = (await listUserInquiries(account.user.id))
      .filter((inquiry) => ownsRecord(account.user.id, inquiry))
      .map((inquiry) => ({
        id: inquiry.id,
        category: inquiry.category,
        status: inquiry.status,
        message: inquiry.message,
        budgetRange: inquiry.budgetRange,
        timeline: inquiry.timeline,
        createdAt: inquiry.createdAt,
      }));
    return Response.json({ inquiries });
  } catch {
    return Response.json({ error: "Inquiry history is unavailable right now." }, { status: 500 });
  }
}
