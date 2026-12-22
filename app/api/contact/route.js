import { randomUUID } from "node:crypto";
import { getAccountForRequest } from "@/lib/account";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { validateContact } from "@/lib/validation.mjs";
import { sendContactEmail } from "@/lib/email";
import { createInquiry } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "contact-inquiry", 5, 10 * 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const parsed = await readJsonBody(request, 12_000);
  if (!parsed.ok) {
    return Response.json({ error: parsed.status === 413 ? "Request is too large." : "Invalid JSON body." }, { status: parsed.status });
  }
  const body = parsed.body;
  const errors = validateContact(body);
  if (Object.keys(errors).length > 0) {
    return Response.json({ error: "Please check the form.", fields: errors }, { status: 400 });
  }

  try {
    const account = await getAccountForRequest(request);
    const inquiry = await createInquiry({
      id: randomUUID(),
      userId: account?.user.id || null,
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      category: body.category,
      message: body.message.trim(),
      budgetRange: body.budgetRange || null,
      timeline: body.timeline || null,
    });

    try {
      await sendContactEmail({
        name: inquiry.name,
        email: inquiry.email,
        category: inquiry.category,
        budgetRange: inquiry.budgetRange,
        timeline: inquiry.timeline,
        message: inquiry.message,
      });
    } catch {
      // The inquiry is safely stored even when optional SMTP delivery is unavailable.
    }

    return Response.json({ ok: true, id: inquiry.id, status: inquiry.status, message: "Message received." }, { status: 201 });
  } catch {
    return Response.json({ error: "Inquiry could not be saved right now." }, { status: 500 });
  }
}
