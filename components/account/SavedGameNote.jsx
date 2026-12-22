"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useSavedGames } from "./SavedGamesProvider";

export default function SavedGameNote({ gameId }) {
  const { t } = useLanguage();
  const { savedIds, savedNotes, saveNote } = useSavedGames();
  const [draft, setDraft] = useState(savedNotes[gameId] || "");
  const [status, setStatus] = useState("idle");
  const saved = savedIds.includes(gameId);

  useEffect(() => setDraft(savedNotes[gameId] || ""), [gameId, savedNotes]);
  if (!saved) return null;

  const handleSave = async () => {
    setStatus("saving");
    const result = await saveNote(gameId, draft.trim());
    setStatus(result.ok ? "saved" : "error");
  };

  return (
    <div className="mt-4 rounded-lg border border-white/10 bg-black/30 p-3">
      <label className="block text-sm text-gray-300">
        <span className="mb-2 block">{t("account.shortlistNote")}</span>
        <textarea value={draft} onChange={(event) => { setDraft(event.target.value); setStatus("idle"); }} maxLength={500} rows={3} className="w-full rounded-lg border border-white/10 bg-[#0b0907] p-3 text-sm text-white outline-none focus:border-[#DC7000]" />
      </label>
      <div className="mt-2 flex items-center gap-3">
        <button type="button" disabled={status === "saving"} onClick={handleSave} className="rounded-md bg-[#DC7000] px-3 py-2 text-sm font-medium text-white hover:bg-[#F08016] disabled:opacity-60">
          {status === "saving" ? t("account.saving") : t("account.saveNote")}
        </button>
        {status === "saved" && <span role="status" className="text-xs text-green-400">{t("account.noteSaved")}</span>}
        {status === "error" && <span role="alert" className="text-xs text-red-400">{t("account.saveFailed")}</span>}
      </div>
    </div>
  );
}
