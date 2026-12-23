import Link from "next/link";
import { redirect } from "next/navigation";
import ProfileForm from "./profile-form";
import UserListsTabs from "@/components/account/UserListsTabs";
import { getCurrentUser } from "@/lib/session";
import ScrollReveal from "@/components/ScrollReveal";
import Translate from "@/components/i18n/Translate";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fprofile");

  return (
    <main className="mx-auto min-h-[calc(100dvh-88px)] max-w-5xl px-6 py-14 text-white">
      <ScrollReveal className="mb-10 flex flex-wrap items-end justify-between gap-5">
        <div>
          <Translate id="nav.account" as="p" className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#E87D0E]" />
          <Translate id="profile.title" as="h1" className="text-4xl font-bold" />
          <Translate id="profile.body" as="p" className="mt-3 max-w-2xl text-gray-400" />
        </div>
        <Link href="/dashboard" className="rounded-lg border border-white/15 px-4 py-2 text-sm text-gray-200 transition hover:border-[#DC7000] hover:text-white">
          <Translate id="profile.back" />
        </Link>
      </ScrollReveal>
      <ScrollReveal>
        <ProfileForm user={user} />
      </ScrollReveal>
      <ScrollReveal>
        <UserListsTabs />
      </ScrollReveal>
    </main>
  );
}
