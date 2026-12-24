import { getCurrentUser } from "@/lib/session";
import { isAdminUser } from "@/lib/account";
import AdminAccessNotice from "@/components/admin/AdminAccessNotice";
import AdminNav from "@/components/admin/AdminNav";
import AdminDevlogsClient from "@/components/admin/AdminDevlogsClient";

export const dynamic = "force-dynamic";

export default async function AdminDevlogsPage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user || !isAdminUser(user)) {
    return <AdminAccessNotice user={user} nextPath="/admin/devlogs" />;
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-12 text-white sm:px-6 sm:py-14">
      <AdminNav current="/admin/devlogs" />
      <AdminDevlogsClient />
    </main>
  );
}
