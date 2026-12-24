import { NextResponse } from "next/server";
import { getAccountForRequest, isAdminUser } from "@/lib/account";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

export async function POST(request) {
  const rate = checkRateLimit(request, "admin-upload", 20, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  const account = await getAccountForRequest(request);
  if (!account) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  if (!isAdminUser(account.user)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (!file.type || !ALLOWED_IMAGE_TYPES.has(file.type)) {
      return NextResponse.json({ error: "File must be PNG, JPG, WEBP, or GIF." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 5 MB limit." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;
    return NextResponse.json({ url: dataUrl });
  } catch {
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
