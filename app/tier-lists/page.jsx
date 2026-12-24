import { getCurrentUser } from "@/lib/session";
import { listGames, listPublicTierLists } from "@/lib/cms";
import TierListsClient from "@/components/tier-lists/TierListsClient";

export const dynamic = "force-dynamic";

export default async function TierListsPage({ searchParams }) {
  const initialShare = typeof searchParams?.share === "string" ? searchParams.share.trim() : "";
  const user = await getCurrentUser().catch(() => null);
  const [tierLists, games] = await Promise.all([
    listPublicTierLists(user?.id || null),
    listGames({ includeArchived: false }),
  ]);

  return (
    <TierListsClient
      initialTierLists={tierLists}
      games={games}
      initialUser={user}
      initialShare={initialShare}
    />
  );
}
