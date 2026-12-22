import { GAME_CONCEPTS } from "@/lib/catalog";
import { translate } from "@/components/i18n/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const requestedLocale = new URL(request.url).searchParams.get("lang");
  const locale = ["en", "az", "ru"].includes(requestedLocale) ? requestedLocale : "en";
  return Response.json(GAME_CONCEPTS.map((game) => ({
    id: game.id,
    titleKey: game.title,
    title: translate(locale, game.title),
    descriptionKey: game.description,
    description: translate(locale, game.description),
    genreKey: `genre.${game.genre}`,
    genre: translate(locale, `genre.${game.genre}`),
    platformIds: game.platforms,
    platforms: game.platforms.map((platform) => translate(locale, `platform.${platform}`)),
    statusKey: `concept.status.${game.status}`,
    status: translate(locale, `concept.status.${game.status}`),
    engine: game.engine,
    buildNoteKey: game.buildNote,
    buildNotes: translate(locale, game.buildNote),
    image: game.image,
    type: "studio-concept",
  })));
}
