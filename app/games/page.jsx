"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ScrollReveal from "@/components/ScrollReveal";
import { GAME_CONCEPTS, GAME_GENRES, GAME_PLATFORMS } from "@/lib/catalog";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import SavedGameButton from "@/components/account/SavedGameButton";
import SavedGameNote from "@/components/account/SavedGameNote";

export default function GamesPage() {
  const { locale, t } = useLanguage();
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("all");
  const [platform, setPlatform] = useState("all");
  const [sort, setSort] = useState("featured");
  const [games, setGames] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const selected = games.find((game) => game.id === selectedId) || null;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    fetch(`/api/games?lang=${encodeURIComponent(locale)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("catalog_load_failed");
        const data = await response.json();
        setGames(Array.isArray(data) ? data : []);
      })
      .catch((error) => { if (error.name !== "AbortError") setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [locale, reload]);

  useEffect(() => {
    const concept = new URLSearchParams(window.location.search).get("concept");
    if (concept) setSelectedId(concept);
  }, []);

  useEffect(() => {
    if (!selected) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedId(null);
        if (window.location.search) window.history.replaceState(null, "", "/games");
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selected]);

  const concepts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale);
    const result = games.filter((game) => {
      const matchesGenre = genre === "all" || game.genreKey === `genre.${genre}`;
      const matchesPlatform = platform === "all" || game.platformIds.includes(platform);
      const matchesSearch = !query || `${game.title} ${game.description} ${game.genre}`.toLocaleLowerCase(locale).includes(query);
      return matchesGenre && matchesPlatform && matchesSearch;
    });
    if (sort === "az") result.sort((first, second) => first.title.localeCompare(second.title, locale));
    return result;
  }, [games, genre, locale, platform, search, sort]);

  const closeDetail = () => {
    setSelectedId(null);
    if (window.location.search) window.history.replaceState(null, "", "/games");
  };

  return (
    <main className="mx-auto mt-16 min-h-[65vh] max-w-6xl px-6 pb-16">
      <header className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]">{t("projects.concept")}</p>
        <h1 className="mt-3 text-4xl font-bold">{t("catalog.title")}</h1>
        <p className="mt-4 text-gray-300">{t("catalog.body")}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/devlogs" className="rounded-full border border-white/15 bg-black/30 px-4 py-1.5 text-xs font-medium text-[#F29A3F] transition-colors hover:border-[#DC7000] hover:bg-[#DC7000]/10">
            {t("nav.devlogs")} · {t("nav.devlogsDesc")}
          </Link>
          <Link href="/tier-lists" className="rounded-full border border-white/15 bg-black/30 px-4 py-1.5 text-xs font-medium text-[#F29A3F] transition-colors hover:border-[#DC7000] hover:bg-[#DC7000]/10">
            {t("nav.tierLists")} · {t("nav.tierListsDesc")}
          </Link>
        </div>
      </header>

      <section aria-label={t("catalog.title")} className="mt-10 rounded-xl border border-white/10 bg-black/30 p-4 md:p-5">
        <div className="grid gap-4 md:grid-cols-4">
          <label className="md:col-span-1">
            <span className="mb-2 block text-sm text-gray-300">{t("catalog.search")}</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("catalog.search")}
              className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-white outline-none focus:border-[#DC7000]"
            />
          </label>
          <label>
            <span className="mb-2 block text-sm text-gray-300">{t("catalog.category")}</span>
            <select value={genre} onChange={(event) => setGenre(event.target.value)} className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-white outline-none focus:border-[#DC7000]">
              <option value="all">{t("catalog.all")}</option>
              {GAME_GENRES.map((value) => <option key={value} value={value}>{t(`genre.${value}`)}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-2 block text-sm text-gray-300">{t("catalog.platform")}</span>
            <select value={platform} onChange={(event) => setPlatform(event.target.value)} className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-white outline-none focus:border-[#DC7000]">
              <option value="all">{t("catalog.all")}</option>
              {GAME_PLATFORMS.map((value) => <option key={value} value={value}>{t(`platform.${value}`)}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-2 block text-sm text-gray-300">{t("catalog.sort")}</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)} className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-white outline-none focus:border-[#DC7000]">
              <option value="featured">{t("catalog.sortFeatured")}</option>
              <option value="az">{t("catalog.sortAZ")}</option>
            </select>
          </label>
        </div>
      </section>

      {loading ? <p className="mt-12 rounded-xl border border-white/10 p-8 text-center text-gray-300">{t("catalog.loading")}</p> : failed ? (
        <div className="mt-12 rounded-xl border border-red-400/20 p-8 text-center">
          <p role="alert" className="text-red-300">{t("catalog.error")}</p>
          <button onClick={() => setReload((value) => value + 1)} className="mt-4 rounded-lg border border-[#DC7000] px-4 py-2 text-sm text-[#F29A3F]">{t("catalog.retry")}</button>
        </div>
      ) : concepts.length ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {concepts.map((game, index) => (
            <ScrollReveal key={game.id} delay={index * 60} as="article" className="overflow-hidden rounded-xl border border-white/10 bg-[#120d09]">
              <Image
                src={game.image}
                alt={game.titleKey ? t(game.titleKey) : game.title}
                width={640}
                height={420}
                unoptimized={String(game.image).startsWith("data:")}
                className="aspect-square w-full bg-[#090604] object-contain"
              />
              <div className="p-5">
                <p className="text-xs uppercase tracking-widest text-[#F29A3F]">{game.genre}</p>
                <span className="mt-2 inline-flex rounded-full border border-[#DC7000]/50 bg-[#DC7000]/10 px-2.5 py-1 text-xs text-[#F4A652]">{game.status}</span>
                <h2 className="mt-2 text-xl font-semibold">{game.title}</h2>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-gray-400">{game.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-white/10 px-2 py-1 text-[11px] text-gray-400">{game.engine}</span>
                  {game.platforms.map((value) => <span key={value} className="rounded-full border border-white/10 px-2 py-1 text-[11px] text-gray-400">{value}</span>)}
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button onClick={() => setSelectedId(game.id)} className="rounded-lg border border-[#DC7000] px-4 py-2 text-sm text-[#F29A3F] transition-colors hover:bg-[#DC7000] hover:text-white">
                    {t("catalog.details")}
                  </button>
                  <SavedGameButton gameId={game.id} titleKey={game.titleKey || game.title} />
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      ) : (
        <p className="mt-12 rounded-xl border border-white/10 p-8 text-center text-gray-300">{t("catalog.empty")}</p>
      )}

      {selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-6" onClick={closeDetail} role="presentation">
          <section className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#17100a] p-6 shadow-2xl md:p-8" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="concept-title">
            <p className="text-xs uppercase tracking-widest text-[#F29A3F]">{selected.genre}</p>
            <h2 id="concept-title" className="mt-2 text-2xl font-bold">{selected.title}</h2>
            <p className="mt-4 leading-7 text-gray-300">{selected.description}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-[#DC7000]/50 px-3 py-1 text-[#F4A652]">{selected.status}</span>
              <span className="rounded-full border border-white/15 px-3 py-1 text-gray-300">{t("catalog.engine")}: {selected.engine}</span>
            </div>
            <h3 className="mt-6 text-sm font-semibold text-gray-200">{t("catalog.platforms")}</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {selected.platforms.map((value) => <li key={value} className="rounded-full border border-white/10 px-3 py-1 text-sm text-gray-300">{value}</li>)}
            </ul>
            <div className="mt-5 rounded-lg border border-white/10 bg-black/25 p-4">
              <h3 className="text-sm font-semibold text-gray-200">{t("catalog.buildNotes")}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-400">{selected.buildNotes}</p>
            </div>
            <div className="mt-5"><SavedGameButton gameId={selected.id} titleKey={selected.titleKey} /></div>
            <SavedGameNote gameId={selected.id} />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/games/${selected.id}`} className="rounded-lg bg-[#DC7000] px-4 py-2 font-medium text-white hover:bg-[#F08016]">
                {t("games.viewFullPage")}
              </Link>
              <Link href="/contact" onClick={closeDetail} className="rounded-lg border border-[#DC7000] px-4 py-2 text-[#F29A3F] transition-colors hover:bg-[#DC7000] hover:text-white">
                {t("catalog.inquire")}
              </Link>
              <button onClick={closeDetail} className="rounded-lg border border-white/20 px-4 py-2 text-gray-200 hover:border-[#DC7000]">
                {t("catalog.close")}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
