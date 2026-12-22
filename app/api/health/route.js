import { dbQuery } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await dbQuery("SELECT 1");
    return Response.json({ ok: true, timestamp: new Date().toISOString() });
  } catch {
    return Response.json({ ok: false, error: "Database is unavailable." }, { status: 503 });
  }
}
