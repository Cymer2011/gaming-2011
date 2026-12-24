import { getCurrentUser } from "@/lib/session";
import { isAdminUser } from "@/lib/account";
import AdminAccessNotice from "@/components/admin/AdminAccessNotice";
import AdminNav from "@/components/admin/AdminNav";
import Translate from "@/components/i18n/Translate";
import AdminReviewTable from "@/components/account/AdminReviewTable";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user || !isAdminUser(user)) {
    return <AdminAccessNotice user={user} nextPath="/admin/reviews" />;
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-12 text-white sm:px-6 sm:py-14">
      <AdminNav current="/admin/reviews" />
      <Translate id="admin.kicker" as="p" className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]" />
      <Translate id="admin.nav.reviews" as="h1" className="mt-2 text-4xl font-bold" />
      <Translate id="admin.cards.reviewsDesc" as="p" className="mt-3 text-gray-400" />
      <AdminReviewTable />
    </main>
  );
}
