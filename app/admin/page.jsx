import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { isAdminUser } from "@/lib/account";
import Translate from "@/components/i18n/Translate";
import AdminAccessNotice from "@/components/admin/AdminAccessNotice";
import AdminNav from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

const cards = [
  { href: "/admin/stats", titleKey: "admin.nav.stats", descKey: "admin.cards.statsDesc" },
  { href: "/admin/inquiries", titleKey: "admin.nav.inquiries", descKey: "admin.cards.inquiriesDesc" },
  { href: "/admin/reviews", titleKey: "admin.nav.reviews", descKey: "admin.cards.reviewsDesc" },
  { href: "/admin/games", titleKey: "admin.nav.games", descKey: "admin.cards.gamesDesc" },
  { href: "/admin/devlogs", titleKey: "admin.nav.devlogs", descKey: "admin.cards.devlogsDesc" },
  { href: "/admin/playtests", titleKey: "admin.nav.playtests", descKey: "admin.cards.playtestsDesc" },
];

export default async function AdminDashboardPage() {
  const user = await getCurrentUser().catch(() => null);
  if (!user || !isAdminUser(user)) {
    return <AdminAccessNotice user={user} nextPath="/admin" />;
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-12 text-white sm:px-6 sm:py-14">
      <AdminNav current="/admin" />
      <Translate id="admin.kicker" as="p" className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]" />
      <Translate id="admin.title" as="h1" className="mt-2 text-4xl font-bold" />
      <Translate id="admin.body" as="p" className="mt-3 text-gray-400" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-xl border border-white/10 bg-black/40 p-5 text-center transition-colors hover:border-[#DC7000]"
          >
            <Translate id={card.titleKey} as="p" className="text-xl font-bold text-[#F29A3F]" />
            <Translate id={card.descKey} as="p" className="mt-1.5 text-sm text-gray-400" />
          </Link>
        ))}
      </div>
    </main>
  );
}
