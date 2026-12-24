"use client";

import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function AdminAccessNotice({ user, nextPath = "/admin" }) {
  const { t } = useLanguage();
  const signInHref = `/sign-in?next=${encodeURIComponent(nextPath)}`;

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-3xl items-center px-4 py-14 text-white sm:px-6">
      <section className="w-full rounded-2xl border border-[#DC7000]/35 bg-gradient-to-br from-[#2b1700]/70 via-[#140e09] to-black p-6 shadow-2xl sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F29A3F]">
          {t("admin.kicker")}
        </p>

        {!user ? (
          <>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{t("admin.access.signInTitle")}</h1>
            <p className="mt-3 text-sm leading-6 text-gray-300">{t("admin.access.signInBody")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={signInHref}
                className="rounded-lg bg-[#DC7000] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F08016]"
              >
                {t("admin.access.signInCta")}
              </Link>
              <Link
                href="/devlogs"
                className="rounded-lg border border-white/15 px-4 py-2.5 text-sm text-gray-200 transition-colors hover:border-[#DC7000]"
              >
                {t("nav.devlogs")}
              </Link>
              <Link
                href="/tier-lists"
                className="rounded-lg border border-white/15 px-4 py-2.5 text-sm text-gray-200 transition-colors hover:border-[#DC7000]"
              >
                {t("nav.tierLists")}
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{t("admin.access.forbiddenTitle")}</h1>
            <p className="mt-2 text-xs text-[#F29A3F]">
              {t("admin.access.signedInAs", { email: user.email })}
            </p>
            <p className="mt-3 text-sm leading-6 text-gray-300">{t("admin.access.forbiddenBody")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="rounded-lg bg-[#DC7000] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F08016]"
              >
                {t("admin.access.backDashboard")}
              </Link>
              <Link
                href={signInHref}
                className="rounded-lg border border-[#DC7000]/50 px-4 py-2.5 text-sm text-[#F29A3F] transition-colors hover:bg-[#DC7000]/15"
              >
                {t("admin.access.switchAccount")}
              </Link>
              <Link
                href="/games"
                className="rounded-lg border border-white/15 px-4 py-2.5 text-sm text-gray-200 transition-colors hover:border-[#DC7000]"
              >
                {t("admin.access.explorePublic")}
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
