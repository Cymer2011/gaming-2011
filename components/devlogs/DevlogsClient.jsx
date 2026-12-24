"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import LocalizedDate from "@/components/i18n/LocalizedDate";

const CHANGE_BADGES = {
  added: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  improved: "border-[#DC7000]/50 bg-[#DC7000]/15 text-[#F29A3F]",
  fixed: "border-sky-500/40 bg-sky-500/10 text-sky-300",
};

const PLAYTEST_BADGES = {
  open: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  confirmed: "border-[#DC7000]/50 bg-[#DC7000]/15 text-[#F29A3F]",
  fixed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  dismissed: "border-white/15 bg-white/5 text-gray-400",
};

export default function DevlogsClient({ initialDevlogs, initialPlaytests, games, initialGame = "" }) {
  const { t, locale } = useLanguage();
  const [selectedGame, setSelectedGame] = useState(initialGame);
  const [search, setSearch] = useState("");
  const [playtests, setPlaytests] = useState(initialPlaytests);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportForm, setReportForm] = useState({
    gameSlug: initialGame || games[0]?.id || "cyberpunk",
    title: "",
    timestampMmss: "",
    description: "",
  });
  const [reportStatus, setReportStatus] = useState("idle");
  const [reportMessage, setReportMessage] = useState("");

  const gameMap = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);

  const getGameName = useCallback(
    (slug) => {
      const found = gameMap.get(slug);
      if (!found) return slug;
      return found.titleKey ? t(found.titleKey) : found.title;
    },
    [gameMap, t]
  );

  const filteredDevlogs = useMemo(() => {
    const q = search.trim().toLocaleLowerCase(locale);
    return initialDevlogs.filter((item) => {
      const gameMatch = !selectedGame || item.gameSlug === selectedGame;
      const text = `${item.title} ${item.summary} ${item.version} ${getGameName(item.gameSlug)}`.toLocaleLowerCase(locale);
      return gameMatch && (!q || text.includes(q));
    });
  }, [initialDevlogs, selectedGame, search, locale, getGameName]);

  const filteredPlaytests = useMemo(() => {
    return playtests.filter((p) => !selectedGame || p.gameSlug === selectedGame);
  }, [playtests, selectedGame]);

  const submitPlaytest = async (event) => {
    event.preventDefault();
    setReportStatus("loading");
    setReportMessage("");
    try {
      const res = await fetch("/api/playtests", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reportForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReportStatus("error");
        setReportMessage(data.error || t("devlogs.playtestError"));
        return;
      }
      if (data.playtest) {
        setPlaytests((prev) => [data.playtest, ...prev]);
      }
      setReportStatus("success");
      setReportMessage(t("devlogs.playtestSuccess"));
      setReportForm((prev) => ({ ...prev, title: "", timestampMmss: "", description: "" }));
    } catch {
      setReportStatus("error");
      setReportMessage(t("devlogs.playtestError"));
    }
  };

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-12 text-white sm:px-6 sm:py-14">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]">
          {t("devlogs.kicker")}
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{t("devlogs.title")}</h1>
        <p className="mt-3 text-gray-300">{t("devlogs.body")}</p>
      </header>

      <section aria-label={t("devlogs.filterGame")} className="mt-8 rounded-xl border border-white/10 bg-black/35 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-gray-400">
              {t("devlogs.filterGame")}
            </span>
            <select
              value={selectedGame}
              onChange={(e) => setSelectedGame(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-sm text-white outline-none focus:border-[#DC7000]"
            >
              <option value="">{t("devlogs.allGames")}</option>
              {games.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.titleKey ? t(g.titleKey) : g.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block lg:col-span-2">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-gray-400">
              {t("catalog.search")}
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("devlogs.search")}
              className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-sm text-white outline-none focus:border-[#DC7000]"
            />
          </label>
        </div>
      </section>

      {filteredDevlogs.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-white/15 p-8 text-center text-gray-400">
          {t("devlogs.empty")}
        </p>
      ) : (
        <div className="mt-8 space-y-6">
          {filteredDevlogs.map((devlog) => (
            <article
              key={devlog.id}
              className="overflow-hidden rounded-2xl border border-white/10 bg-[#120d09]/90 p-5 shadow-xl sm:p-6"
            >
              <div className="grid gap-6 md:grid-cols-12">
                {devlog.mediaUrl && (
                  <div className="md:col-span-4">
                    <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-black/40">
                      <Image
                        src={devlog.mediaUrl}
                        alt={devlog.title}
                        fill
                        unoptimized={String(devlog.mediaUrl).startsWith("data:")}
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                    </div>
                  </div>
                )}
                <div className={devlog.mediaUrl ? "md:col-span-8" : "md:col-span-12"}>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-[#DC7000]/60 bg-[#DC7000]/15 px-2.5 py-1 font-semibold text-[#F29A3F]">
                      {devlog.version}
                    </span>
                    <Link
                      href={`/games/${encodeURIComponent(devlog.gameSlug)}`}
                      className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-gray-200 transition-colors hover:border-[#DC7000] hover:text-[#F29A3F]"
                    >
                      {getGameName(devlog.gameSlug)}
                    </Link>
                    <span className="text-gray-500">
                      <LocalizedDate value={devlog.publishedAt} />
                    </span>
                  </div>

                  <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">{devlog.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-gray-300">{devlog.summary}</p>

                  {Array.isArray(devlog.changes) && devlog.changes.length > 0 && (
                    <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        {t("devlogs.changes")}
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {devlog.changes.map((entry, idx) => {
                          const changeType = ["added", "improved", "fixed"].includes(entry?.type)
                            ? entry.type
                            : "improved";
                          const text = typeof entry === "string" ? entry : entry?.text || "";
                          if (!text) return null;
                          return (
                            <li key={idx} className="flex flex-wrap items-start gap-2 text-sm text-gray-200">
                              <span
                                className={`mt-0.5 shrink-0 rounded border px-2 py-0.5 text-[11px] font-medium ${CHANGE_BADGES[changeType]}`}
                              >
                                {t(`devlogs.change.${changeType}`)}
                              </span>
                              <span className="min-w-0 flex-1 leading-6">{text}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      href={`/games/${encodeURIComponent(devlog.gameSlug)}`}
                      className="inline-block rounded-lg border border-[#DC7000] px-4 py-2 text-xs font-semibold text-[#F29A3F] transition-colors hover:bg-[#DC7000] hover:text-white"
                    >
                      {t("devlogs.viewGame")}
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="mt-14 border-t border-white/10 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">{t("devlogs.playtestsTitle")}</h2>
            <p className="mt-1 text-sm text-gray-400">{t("devlogs.playtestsBody")}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowReportForm((v) => !v)}
            className="rounded-lg border border-[#DC7000] bg-[#DC7000] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-transparent hover:text-[#DC7000]"
          >
            {showReportForm ? t("admin.cms.cancel") : t("devlogs.submitPlaytest")}
          </button>
        </div>

        {showReportForm && (
          <form onSubmit={submitPlaytest} className="mt-6 rounded-xl border border-white/10 bg-black/40 p-5">
            <h3 className="text-lg font-semibold">{t("devlogs.playtestFormTitle")}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs text-gray-400">{t("devlogs.playtestGame")}</span>
                <select
                  value={reportForm.gameSlug}
                  onChange={(e) => setReportForm((f) => ({ ...f, gameSlug: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-sm text-white"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.titleKey ? t(g.titleKey) : g.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-gray-400">{t("devlogs.playtestTitle")}</span>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={140}
                  value={reportForm.title}
                  onChange={(e) => setReportForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-gray-400">{t("devlogs.playtestTimestamp")}</span>
                <input
                  type="text"
                  placeholder="02:15"
                  maxLength={16}
                  value={reportForm.timestampMmss}
                  onChange={(e) => setReportForm((f) => ({ ...f, timestampMmss: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-sm text-white"
                />
              </label>
            </div>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs text-gray-400">{t("devlogs.playtestDesc")}</span>
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={3}
                value={reportForm.description}
                onChange={(e) => setReportForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-sm text-white"
              />
            </label>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={reportStatus === "loading"}
                className="rounded-lg bg-[#DC7000] px-4 py-2 text-sm font-semibold text-white hover:bg-[#F08016] disabled:opacity-60"
              >
                {reportStatus === "loading" ? t("devlogs.playtestSending") : t("devlogs.playtestSend")}
              </button>
              {reportMessage && (
                <p
                  role={reportStatus === "error" ? "alert" : "status"}
                  className={`text-sm ${reportStatus === "error" ? "text-red-400" : "text-emerald-400"}`}
                >
                  {reportMessage}
                </p>
              )}
            </div>
          </form>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {filteredPlaytests.map((report) => (
            <article key={report.id} className="rounded-xl border border-white/10 bg-black/35 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#F29A3F]">{getGameName(report.gameSlug)}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 font-medium ${PLAYTEST_BADGES[report.status] || PLAYTEST_BADGES.open}`}
                >
                  {t(`playtest.status.${report.status}`)}
                </span>
              </div>
              <h3 className="mt-2 font-semibold text-white">{report.title}</h3>
              <p className="mt-2 text-xs leading-5 text-gray-400">{report.description}</p>
              <p className="mt-3 text-[11px] text-gray-500">
                {report.timestampMmss ? `@ ${report.timestampMmss} · ` : ""}
                <LocalizedDate value={report.createdAt} />
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
