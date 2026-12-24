import { NextResponse } from "next/server";
import { listDevlogs, listGames } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const gameSlug = searchParams.get("game")?.trim() || "";
  const [devlogs, games] = await Promise.all([
    listDevlogs({ includeArchived: false, gameSlug }),
    listGames({ includeArchived: false }),
  ]);
  return NextResponse.json({ devlogs, games });
}
