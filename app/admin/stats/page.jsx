import { getCurrentUser } from "@/lib/session";
import { isAdminUser } from "@/lib/account";
import AdminAccessNotice from "@/components/admin/AdminAccessNotice";
import AdminNav from "@/components/admin/AdminNav";
import Translate from "@/components/i18n/Translate";
import AdminStats from "@/components/account/AdminStats";

export const dynamic = "force-dynamic";

export default async function AdminStatsPage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user || !isAdminUser(user)) {
    return <AdminAccessNotice user={user} nextPath="/admin/stats" />;
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-12 text-white sm:px-6 sm:py-14">
      <AdminNav current="/admin/stats" />
      <Translate id="admin.kicker" as="p" className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]" />
      <Translate id="admin.nav.stats" as="h1" className="mt-2 text-4xl font-bold" />
      <Translate id="admin.cards.statsDesc" as="p" className="mt-3 text-gray-400" />
      <AdminStats />
    </main>
  );
}
