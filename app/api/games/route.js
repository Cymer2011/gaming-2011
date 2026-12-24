import { listGames } from "@/lib/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const requestedLocale = new URL(request.url).searchParams.get("lang");
  const locale = ["en", "az", "ru"].includes(requestedLocale) ? requestedLocale : "en";
  const games = await listGames({ includeArchived: false, locale });

  return Response.json(
    games.map((game) => ({
      id: game.id,
      titleKey: game.titleKey,
      title: game.title,
      descriptionKey: game.descriptionKey,
      description: game.description,
      genreKey: game.genreKey,
      genre: game.genreLabel,
      platformIds: game.platformIds,
      platforms: game.platforms,
      statusKey: game.statusKey,
      status: game.statusLabel,
      engine: game.engine,
      buildNoteKey: game.buildNoteKey,
      buildNotes: game.buildNotes,
      image: game.image,
      type: game.type,
    }))
  );
}
