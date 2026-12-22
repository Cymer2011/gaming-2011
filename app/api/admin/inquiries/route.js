import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { listAdminInquiries, updateInquiryByAdmin } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const rate = checkRateLimit(request, "admin-inquiries-read", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  try {
    const account = await getAccountForRequest(request);
    if (!account || !isAdminUser(account.user)) return Response.json({ error: "Not found." }, { status: 404 });
    return Response.json({ inquiries: await listAdminInquiries() });
  } catch {
    return Response.json({ error: "Inquiry queue is unavailable right now." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const rate = checkRateLimit(request, "admin-inquiries-update", 60, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);
  const parsed = await readJsonBody(request, 4096);
  if (!parsed.ok) return Response.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });
  const { id, status, adminNotes = "" } = parsed.body || {};
  if (typeof id !== "string" || !["new", "reviewing", "scheduled", "closed"].includes(status) || typeof adminNotes !== "string" || adminNotes.trim().length > 2000) {
    return Response.json({ error: "Choose a valid inquiry, status, and note." }, { status: 400 });
  }
  try {
    const account = await getAccountForRequest(request);
    if (!account || !isAdminUser(account.user)) return Response.json({ error: "Not found." }, { status: 404 });
    const inquiry = await updateInquiryByAdmin(id, status, adminNotes.trim());
    if (!inquiry) return Response.json({ error: "Inquiry not found." }, { status: 404 });
    return Response.json({ inquiry });
  } catch {
    return Response.json({ error: "Inquiry could not be updated right now." }, { status: 500 });
  }
}
