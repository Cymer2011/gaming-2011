import { getGameBySlug } from "@/lib/cms";
import GameDetailClient from "@/components/games/GameDetailClient";

export const dynamic = "force-dynamic";

export default async function GameDetailPage({ params }) {
  const { slug } = params;
  const game = await getGameBySlug(slug);
  return <GameDetailClient slug={slug} game={game} />;
}
