import { NextResponse } from "next/server";
import { getAccountForRequest } from "@/lib/account";
import { readJsonBody } from "@/lib/request-body";
import { checkRateLimit, createRateLimitResponse } from "@/lib/rate-limit";
import { updateUserProfile } from "@/lib/store";
import { signToken, setAuthCookie } from "@/lib/auth.mjs";
import fs from "node:fs/promises";
import path from "node:path";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "avatars");
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const rate = checkRateLimit(request, "avatar-upload", 10, 60_000);
  if (!rate.allowed) return createRateLimitResponse(rate);

  try {
    const account = await getAccountForRequest(request);
    if (!account) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get("avatar");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No avatar file provided." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Only JPG, PNG, and WebP images are allowed." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Image must be under 2MB." }, { status: 400 });
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const ext = file.name.split(".").pop().toLowerCase();
    const filename = `avatar-${account.user.id}-${Date.now()}.${ext}`;
    const filePath = path.join(UPLOAD_DIR, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filePath, buffer);

    const avatarUrl = `${BASE_URL}/uploads/avatars/${filename}`;

    account.user = await updateUserProfile(account.user.id, {
      name: account.user.name,
      avatar: avatarUrl,
      preferredPlatform: account.user.preferredPlatform,
      preferredLanguage: account.user.preferredLanguage,
    });

    const response = NextResponse.json({ ok: true, message: "Avatar updated.", user: { id: account.user.id, name: account.user.name, email: account.user.email, avatar: account.user.avatar } });
    setAuthCookie(response, signToken({ id: account.user.id, ver: account.user.authVersion || 0 }));
    return response;
  } catch {
    return NextResponse.json({ error: "Avatar could not be uploaded right now." }, { status: 500 });
  }
}