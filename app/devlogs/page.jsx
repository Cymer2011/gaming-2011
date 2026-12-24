import { listDevlogs, listGames, listPlaytests } from "@/lib/cms";
import DevlogsClient from "@/components/devlogs/DevlogsClient";

export const dynamic = "force-dynamic";

export default async function DevlogsPage({ searchParams }) {
  const initialGame = typeof searchParams?.game === "string" ? searchParams.game.trim() : "";
  const [devlogs, playtests, games] = await Promise.all([
    listDevlogs({ includeArchived: false }),
    listPlaytests({ includeArchived: false }),
    listGames({ includeArchived: false }),
  ]);

  return (
    <DevlogsClient
      initialDevlogs={devlogs}
      initialPlaytests={playtests}
      games={games}
      initialGame={initialGame}
    />
  );
}
