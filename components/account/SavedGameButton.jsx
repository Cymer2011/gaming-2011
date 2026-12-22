"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useSavedGames } from "./SavedGamesProvider";

export default function SavedGameButton({ gameId, titleKey = "catalog.title", className = "" }) {
  const router = useRouter();
  const { t } = useLanguage();
  const { savedIds, authenticated, loading, loadError, toggleGame } = useSavedGames();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const saved = savedIds.includes(gameId);

  const handleClick = async () => {
    setFailed(false);
    if (loading || pending) return;
    if (!authenticated) {
      const next = `${window.location.pathname}${window.location.search}`;
      router.push(`/sign-in?next=${encodeURIComponent(next)}`);
      return;
    }
    setPending(true);
    const result = await toggleGame(gameId);
    setPending(false);
    if (!result.ok) {
      if (result.authRequired) {
        const next = `${window.location.pathname}${window.location.search}`;
        router.push(`/sign-in?next=${encodeURIComponent(next)}`);
      } else {
        setFailed(true);
      }
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading || pending || loadError}
        aria-pressed={saved}
        aria-label={`${saved ? t("account.saved") : t("account.save")} ${t(titleKey)}`}
        className={`rounded-lg border border-[#DC7000]/70 bg-black/80 px-3 py-2 text-sm font-medium text-[#F29A3F] transition-colors hover:bg-[#DC7000] hover:text-white disabled:cursor-wait disabled:opacity-60 ${className}`}
      >
        {pending ? t("account.saving") : !authenticated ? t("account.signInToSave") : saved ? `★ ${t("account.saved")}` : `☆ ${t("account.save")}`}
      </button>
      {loadError && <span role="alert" className="text-xs text-red-300">{t("account.saveFailed")}</span>}
      {failed && <span role="alert" className="text-xs text-red-300">{t("account.saveFailed")}</span>}
    </span>
  );
}
