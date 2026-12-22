"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GAME_CONCEPTS } from "@/lib/catalog";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useSavedGames } from "./SavedGamesProvider";
import SavedGameNote from "./SavedGameNote";
import LocalizedDate from "@/components/i18n/LocalizedDate";
import Translate from "@/components/i18n/Translate";

export default function DashboardActivity({ createdAt }) {
  const { t } = useLanguage();
  const { savedIds, loading: savedLoading, loadError: savedFailed } = useSavedGames();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const savedGames = GAME_CONCEPTS.filter((game) => savedIds.includes(game.id));
  const activeInquiries = inquiries.filter((inquiry) => inquiry.status !== "closed").length;

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/account/inquiries", { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("inquiries_load_failed");
        const data = await response.json();
        setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
      })
      .catch((error) => { if (error.name !== "AbortError") setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  return (
    <>
      <section aria-label={t("dashboard.overview")} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-xl border border-white/10 bg-black/40 p-6">
          <Translate id="dashboard.savedCount" as="p" className="text-sm text-gray-400" />
          <p className="mt-3 text-3xl font-bold text-[#F29A3F]">{savedLoading || savedFailed ? "—" : savedIds.length}</p>
        </article>
        <article className="rounded-xl border border-white/10 bg-black/40 p-6">
          <Translate id="dashboard.activeInquiries" as="p" className="text-sm text-gray-400" />
          <p className="mt-3 text-3xl font-bold text-[#F29A3F]">{loading ? "—" : failed ? "—" : activeInquiries}</p>
        </article>
        <article className="rounded-xl border border-white/10 bg-black/40 p-6">
          <Translate id="dashboard.member" as="p" className="text-sm text-gray-400" />
          <p className="mt-3 text-2xl font-bold"><LocalizedDate value={createdAt} fallbackId="dashboard.recently" /></p>
          <Translate id="dashboard.memberHint" as="p" className="mt-2 text-sm text-gray-500" />
        </article>
      </section>

      <section className="mt-10 rounded-2xl border border-white/10 bg-black/40 p-6 md:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Translate id="account.savedGames" as="h2" className="text-2xl font-bold" />
          <Link href="/games" className="text-sm font-medium text-[#F29A3F] hover:text-white"><Translate id="dashboard.explore" /></Link>
        </div>
        {savedLoading ? <p className="text-sm text-gray-400">{t("dashboard.loading")}</p> : savedFailed ? <p role="alert" className="text-sm text-red-300">{t("dashboard.loadError")}</p> : savedGames.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {savedGames.map((game) => <li key={game.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <Link href={`/games?concept=${game.id}`} className="font-medium text-gray-100 hover:text-[#F29A3F]"><Translate id={game.title} /></Link>
              <SavedGameNote gameId={game.id} />
            </li>)}
          </ul>
        ) : <p className="rounded-xl border border-dashed border-white/15 px-5 py-7 text-center text-gray-400">{t("dashboard.savedEmpty")}</p>}
      </section>

      <section className="mt-10 rounded-2xl border border-white/10 bg-black/40 p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><Translate id="dashboard.inquiryHistory" as="h2" className="text-2xl font-bold" /><Translate id="dashboard.inquiryHint" as="p" className="mt-2 text-sm text-gray-400" /></div>
          <Link href="/contact" className="text-sm font-medium text-[#F29A3F] hover:text-white"><Translate id="dashboard.send" /></Link>
        </div>
        {loading ? <p className="text-sm text-gray-400">{t("dashboard.loading")}</p> : failed ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">{t("dashboard.loadError")}</p> : inquiries.length ? (
          <ul className="space-y-3">
            {inquiries.map((inquiry) => <li key={inquiry.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-200">{t(`inquiry.category.${inquiry.category}`)}</span>
                <span className={`rounded-full border px-3 py-1 text-xs ${inquiry.status === "closed" ? "border-white/15 text-gray-400" : "border-[#DC7000]/50 bg-[#DC7000]/10 text-[#F29A3F]"}`}>{t(`inquiry.status.${inquiry.status}`)}</span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-300">{inquiry.message}</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500">
                {inquiry.budgetRange && <span>{t("contact.budget")}: {t(`inquiry.budget.${inquiry.budgetRange}`)}</span>}
                {inquiry.timeline && <span>{t("contact.timeline")}: {t(`inquiry.timeline.${inquiry.timeline}`)}</span>}
                <time><LocalizedDate value={inquiry.createdAt} /></time>
              </div>
            </li>)}
          </ul>
        ) : <p className="rounded-xl border border-dashed border-white/15 px-5 py-8 text-center text-gray-400">{t("dashboard.empty")}</p>}
      </section>
    </>
  );
}
