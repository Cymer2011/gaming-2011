import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { isAdminUser } from "@/lib/account";
import Translate from "@/components/i18n/Translate";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=%2Fadmin");
  if (!isAdminUser(user)) notFound();

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-6 py-14 text-white">
      <Translate id="admin.kicker" as="p" className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]" />
      <Translate id="admin.title" as="h1" className="mt-2 text-4xl font-bold" />
      <Translate id="admin.body" as="p" className="mt-3 text-gray-400" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/stats" className="rounded-xl border border-white/10 bg-black/40 p-5 text-center hover:border-[#DC7000] transition-colors">
          <p className="text-2xl font-bold text-[#F29A3F]">Stats</p>
          <p className="mt-1 text-sm text-gray-400">Dashboard stats</p>
        </Link>
        <Link href="/admin/inquiries" className="rounded-xl border border-white/10 bg-black/40 p-5 text-center hover:border-[#DC7000] transition-colors">
          <p className="text-2xl font-bold text-[#F29A3F]">Inquiries</p>
          <p className="mt-1 text-sm text-gray-400">Manage inquiries</p>
        </Link>
        <Link href="/admin/games" className="rounded-xl border border-white/10 bg-black/40 p-5 text-center hover:border-[#DC7000] transition-colors">
          <p className="text-2xl font-bold text-[#F29A3F]">Games</p>
          <p className="mt-1 text-sm text-gray-400">CRUD games</p>
        </Link>
        <Link href="/admin/reviews" className="rounded-xl border border-white/10 bg-black/40 p-5 text-center hover:border-[#DC7000] transition-colors">
          <p className="text-2xl font-bold text-[#F29A3F]">Reviews</p>
          <p className="mt-1 text-sm text-gray-400">Manage reviews</p>
        </Link>
      </div>
    </main>
  );
}
