import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import ScrollReveal from "@/components/ScrollReveal";
import Translate from "@/components/i18n/Translate";
import DashboardActivity from "@/components/account/DashboardActivity";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fdashboard");

  const displayName = user.name.trim() || user.email.split("@")[0];

  return (
    <main className="mx-auto min-h-[calc(100dvh-88px)] max-w-6xl px-6 py-14 text-white">
      <ScrollReveal as="section" className="relative overflow-hidden rounded-2xl border border-[#DC7000]/30 bg-gradient-to-br from-[#301900] via-[#17100a] to-black p-8 shadow-2xl md:p-12">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-[#DC7000]/10 blur-3xl" />
        <Translate id="dashboard.kicker" as="p" className="relative mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]" />
        <Translate id="dashboard.welcome" values={{ name: displayName }} as="h1" className="relative text-3xl font-bold md:text-5xl" />
        <Translate id="dashboard.body" as="p" className="relative mt-4 max-w-2xl text-gray-300" />
        <div className="relative mt-7 flex flex-wrap gap-3">
          <Link href="/profile" className="rounded-lg bg-[#DC7000] px-5 py-3 font-semibold text-white transition hover:bg-[#F08016]"><Translate id="dashboard.edit" /></Link>
          <Link href="/games" className="rounded-lg border border-white/20 px-5 py-3 font-semibold text-gray-100 transition hover:border-[#DC7000] hover:text-white"><Translate id="dashboard.explore" /></Link>
        </div>
      </ScrollReveal>

      <DashboardActivity createdAt={user.createdAt} />
    </main>
  );
}
