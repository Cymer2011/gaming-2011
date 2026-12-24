"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const TIERS = [
  { key: "S", color: "bg-[#DC7000] text-white border-[#F29A3F]" },
  { key: "A", color: "bg-amber-600/80 text-white border-amber-400/60" },
  { key: "B", color: "bg-emerald-700/80 text-white border-emerald-400/60" },
  { key: "C", color: "bg-sky-700/80 text-white border-sky-400/60" },
  { key: "D", color: "bg-zinc-700 text-gray-100 border-zinc-500/60" },
];

const LOCAL_DRAFT_KEY = "gaming-tier-list-draft";

const emptyBoard = () => ({ S: [], A: [], B: [], C: [], D: [] });

export default function TierListsClient({
  initialTierLists,
  games,
  initialUser,
  initialShare = "",
}) {
  const { t } = useLanguage();
  const [tierLists, setTierLists] = useState(initialTierLists);
  const [title, setTitle] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [board, setBoard] = useState(() => {
    if (initialShare) {
      const matched = initialTierLists.find((l) => l.shareSlug === initialShare);
      if (matched) return matched.tiers;
    }
    return { S: ["cyberpunk"], A: ["racer", "traversal"], B: ["ghost", "block"], C: ["coop"], D: [] };
  });
  const [dragGameId, setDragGameId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusType, setStatusType] = useState("info");
  const [copied, setCopied] = useState(false);

  const gameMap = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);

  const getGameTitle = (gameId) => {
    const g = gameMap.get(gameId);
    if (!g) return gameId;
    return g.titleKey ? t(g.titleKey) : g.title;
  };

  useEffect(() => {
    if (initialShare) {
      const matched = initialTierLists.find((l) => l.shareSlug === initialShare);
      if (matched) {
        setTitle(matched.title);
        setBoard(matched.tiers);
        return;
      }
    }
    try {
      const raw = window.localStorage.getItem(LOCAL_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.tiers && typeof parsed.tiers === "object") {
          setBoard({
            S: Array.isArray(parsed.tiers.S) ? parsed.tiers.S : [],
            A: Array.isArray(parsed.tiers.A) ? parsed.tiers.A : [],
            B: Array.isArray(parsed.tiers.B) ? parsed.tiers.B : [],
            C: Array.isArray(parsed.tiers.C) ? parsed.tiers.C : [],
            D: Array.isArray(parsed.tiers.D) ? parsed.tiers.D : [],
          });
          if (typeof parsed.title === "string") setTitle(parsed.title);
        }
      }
    } catch {}
  }, [initialShare, initialTierLists]);

  const assignedSet = useMemo(() => {
    const set = new Set();
    for (const tier of TIERS) {
      for (const id of board[tier.key] || []) set.add(id);
    }
    return set;
  }, [board]);

  const unrankedGames = useMemo(
    () => games.filter((g) => !assignedSet.has(g.id)),
    [games, assignedSet]
  );

  const moveGame = (gameId, targetTier) => {
    if (!gameId) return;
    setBoard((prev) => {
      const next = emptyBoard();
      for (const tier of TIERS) {
        next[tier.key] = (prev[tier.key] || []).filter((id) => id !== gameId);
      }
      if (targetTier && next[targetTier]) {
        next[targetTier] = [...next[targetTier], gameId];
      }
      return next;
    });
    setStatusMessage("");
  };

  const resetBoard = () => {
    setBoard(emptyBoard());
    setTitle("");
    setStatusMessage("");
    try {
      window.localStorage.removeItem(LOCAL_DRAFT_KEY);
    } catch {}
  };

  const loadIntoBuilder = (item) => {
    setTitle(`${item.title}`);
    setBoard({
      S: [...(item.tiers?.S || [])],
      A: [...(item.tiers?.A || [])],
      B: [...(item.tiers?.B || [])],
      C: [...(item.tiers?.C || [])],
      D: [...(item.tiers?.D || [])],
    });
    setStatusMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveTierList = async () => {
    const finalTitle = title.trim() || t("tierLists.listTitlePlaceholder");
    try {
      window.localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify({ title: finalTitle, tiers: board }));
    } catch {}

    if (!initialUser) {
      setStatusType("info");
      setStatusMessage(t("tierLists.savedLocal"));
      return;
    }

    setSaving(true);
    setStatusMessage("");
    try {
      const res = await fetch("/api/tier-lists", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: finalTitle, tiers: board, isPublic }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusType("error");
        setStatusMessage(data.error || t("tierLists.saveError"));
        return;
      }
      if (data.tierList) {
        setTierLists((prev) => [data.tierList, ...prev]);
      }
      setStatusType("success");
      setStatusMessage(t("tierLists.saved"));
    } catch {
      setStatusType("error");
      setStatusMessage(t("tierLists.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const deleteTierList = async (id) => {
    try {
      const res = await fetch("/api/tier-lists", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setTierLists((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {}
  };

  const copyShareUrl = async (slug) => {
    const url = slug
      ? `${window.location.origin}/tier-lists?share=${encodeURIComponent(slug)}`
      : window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const renderGameChip = (gameId, currentTier = null) => {
    const game = gameMap.get(gameId);
    if (!game) return null;
    const gameTitle = getGameTitle(gameId);
    return (
      <div
        key={gameId}
        draggable
        onDragStart={() => setDragGameId(gameId)}
        onDragEnd={() => setDragGameId(null)}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-white/15 bg-[#1b140d] px-2.5 py-2 text-xs shadow-sm cursor-grab active:cursor-grabbing"
      >
        <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded border border-white/10">
          <Image
            src={game.image}
            alt={gameTitle}
            fill
            unoptimized={String(game.image).startsWith("data:")}
            className="object-cover"
            sizes="32px"
          />
        </div>
        <Link href={`/games/${encodeURIComponent(gameId)}`} className="font-medium text-white hover:text-[#F29A3F]">
          {gameTitle}
        </Link>
        <div className="ml-auto flex items-center gap-1" aria-label={`${t("tierLists.moveTo")} ${gameTitle}`}>
          {TIERS.map((tier) => (
            <button
              key={tier.key}
              type="button"
              onClick={() => moveGame(gameId, tier.key)}
              disabled={currentTier === tier.key}
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                currentTier === tier.key
                  ? "bg-[#DC7000] text-white"
                  : "border border-white/15 text-gray-300 hover:border-[#DC7000] hover:text-white"
              }`}
            >
              {tier.key}
            </button>
          ))}
          {currentTier && (
            <button
              type="button"
              onClick={() => moveGame(gameId, null)}
              aria-label={`Remove ${gameTitle} from tier`}
              className="rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-gray-400 hover:border-red-400 hover:text-red-300"
            >
              ×
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-12 text-white sm:px-6 sm:py-14">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]">
          {t("tierLists.kicker")}
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{t("tierLists.title")}</h1>
        <p className="mt-3 text-gray-300">{t("tierLists.body")}</p>
      </header>

      <section className="mt-8 rounded-2xl border border-white/10 bg-black/45 p-4 shadow-xl sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="w-full sm:max-w-md">
            <h2 className="text-xl font-bold">{t("tierLists.builderTitle")}</h2>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs text-gray-400">{t("tierLists.listTitle")}</span>
              <input
                type="text"
                value={title}
                maxLength={80}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("tierLists.listTitlePlaceholder")}
                className="w-full rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-sm text-white outline-none focus:border-[#DC7000]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {initialUser && (
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                {t("tierLists.publicLabel")}
              </label>
            )}
            <button
              type="button"
              onClick={resetBoard}
              className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 transition-colors hover:border-[#DC7000]"
            >
              {t("tierLists.reset")}
            </button>
            <button
              type="button"
              onClick={saveTierList}
              disabled={saving}
              className="rounded-lg bg-[#DC7000] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#F08016] disabled:opacity-60"
            >
              {saving ? t("tierLists.saving") : t("tierLists.save")}
            </button>
          </div>
        </div>

        {!initialUser && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DC7000]/30 bg-[#DC7000]/10 px-4 py-2.5 text-xs text-gray-200">
            <span>{t("tierLists.signInHint")}</span>
            <Link href="/sign-in?next=%2Ftier-lists" className="font-semibold text-[#F29A3F] hover:underline">
              {t("tierLists.signInAction")}
            </Link>
          </div>
        )}

        {statusMessage && (
          <p
            role={statusType === "error" ? "alert" : "status"}
            className={`mt-3 text-sm ${
              statusType === "error"
                ? "text-red-400"
                : statusType === "success"
                  ? "text-emerald-400"
                  : "text-[#F29A3F]"
            }`}
          >
            {statusMessage}
          </p>
        )}

        <div className="mt-6 space-y-2.5">
          {TIERS.map((tier) => (
            <div
              key={tier.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragGameId) moveGame(dragGameId, tier.key);
                setDragGameId(null);
              }}
              className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#120d09] sm:flex-row"
            >
              <div
                className={`flex shrink-0 items-center justify-center border-b px-4 py-2.5 text-lg font-extrabold sm:w-16 sm:border-b-0 sm:border-r ${tier.color}`}
              >
                {tier.key}
              </div>
              <div className="flex min-h-[56px] flex-1 flex-wrap items-center gap-2 p-2.5">
                {(board[tier.key] || []).length === 0 ? (
                  <span className="text-xs text-gray-500">{t("tierLists.emptyTier")}</span>
                ) : (
                  (board[tier.key] || []).map((gameId) => renderGameChip(gameId, tier.key))
                )}
              </div>
            </div>
          ))}
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragGameId) moveGame(dragGameId, null);
            setDragGameId(null);
          }}
          className="mt-5 rounded-xl border border-dashed border-white/15 bg-black/30 p-4"
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            {t("tierLists.unranked")}
          </p>
          {unrankedGames.length === 0 ? (
            <p className="text-xs text-gray-500">—</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {unrankedGames.map((g) => renderGameChip(g.id, null))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">{t("tierLists.communityTitle")}</h2>
            <p className="mt-1 text-sm text-gray-400">{t("tierLists.communityBody")}</p>
          </div>
          {copied && <span className="text-xs text-emerald-400">{t("tierLists.copied")}</span>}
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {tierLists.map((item) => {
            const canDelete =
              !item.isSeed &&
              initialUser &&
              (initialUser.isAdmin || initialUser.id === item.userId);
            return (
              <article
                key={item.id}
                className={`rounded-2xl border bg-black/40 p-5 ${
                  initialShare && initialShare === item.shareSlug
                    ? "border-[#DC7000]"
                    : "border-white/10"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-white">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-gray-400">
                      {t("tierLists.byAuthor", { name: item.authorName })}
                    </p>
                  </div>
                  <span className="rounded-full border border-[#DC7000]/40 bg-[#DC7000]/10 px-2.5 py-0.5 text-[11px] text-[#F29A3F]">
                    {item.isSeed
                      ? t("tierLists.studioPick")
                      : item.isPublic
                        ? t("tierLists.publicBadge")
                        : t("tierLists.privateBadge")}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5">
                  {TIERS.map((tier) => {
                    const slugs = item.tiers?.[tier.key] || [];
                    if (!slugs.length) return null;
                    return (
                      <div key={tier.key} className="flex items-start gap-2 text-xs">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded font-bold ${tier.color}`}
                        >
                          {tier.key}
                        </span>
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {slugs.map((slug) => (
                            <Link
                              key={slug}
                              href={`/games/${encodeURIComponent(slug)}`}
                              className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-gray-200 hover:border-[#DC7000] hover:text-[#F29A3F]"
                            >
                              {getGameTitle(slug)}
                            </Link>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => loadIntoBuilder(item)}
                    className="rounded-lg border border-[#DC7000] px-3 py-1.5 text-xs font-medium text-[#F29A3F] transition-colors hover:bg-[#DC7000] hover:text-white"
                  >
                    {t("tierLists.loadIntoBuilder")}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyShareUrl(item.shareSlug)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-gray-200 transition-colors hover:border-[#DC7000]"
                  >
                    {t("tierLists.copyShare")}
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => deleteTierList(item.id)}
                      className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
                    >
                      {t("tierLists.delete")}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
