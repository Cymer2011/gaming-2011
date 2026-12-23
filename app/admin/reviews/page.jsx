import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { isAdminUser } from "@/lib/account";
import Translate from "@/components/i18n/Translate";
import AdminReviewTable from "@/components/account/AdminReviewTable";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=%2Fadmin%2Freviews");
  if (!isAdminUser(user)) notFound();

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-6 py-14 text-white">
      <Translate id="admin.kicker" as="p" className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]" />
      <Translate id="admin.title" as="h1" className="mt-2 text-4xl font-bold" />
      <Translate id="admin.body" as="p" className="mt-3 text-gray-400" />
      <AdminReviewTable />
    </main>
  );
}
