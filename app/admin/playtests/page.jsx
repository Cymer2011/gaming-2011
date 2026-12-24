import { getCurrentUser } from "@/lib/session";
import { isAdminUser } from "@/lib/account";
import AdminAccessNotice from "@/components/admin/AdminAccessNotice";
import AdminNav from "@/components/admin/AdminNav";
import AdminPlaytestsClient from "@/components/admin/AdminPlaytestsClient";

export const dynamic = "force-dynamic";

export default async function AdminPlaytestsPage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user || !isAdminUser(user)) {
    return <AdminAccessNotice user={user} nextPath="/admin/playtests" />;
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-12 text-white sm:px-6 sm:py-14">
      <AdminNav current="/admin/playtests" />
      <AdminPlaytestsClient />
    </main>
  );
}
