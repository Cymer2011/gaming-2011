"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { GAME_CONCEPTS } from "@/lib/catalog";
import Link from "next/link";

const LIST_TYPES = ["played", "wishlist", "favorites"];

export default function UserListsTabs() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState("played");
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLists = async () => {
    try {
      const response = await fetch("/api/account/lists", { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error("lists_load_failed");
      const data = await response.json();
      setLists(Array.isArray(data.lists) ? data.lists : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLists();
  }, []);

  const handleAdd = async (gameId, listType) => {
    try {
      const response = await fetch("/api/account/lists", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, listType }),
      });
      if (response.ok) {
        void fetchLists();
      }
    } catch {}
  };

  const handleRemove = async (gameId, listType) => {
    try {
      const response = await fetch("/api/account/lists", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, listType }),
      });
      if (response.ok) {
        void fetchLists();
      }
    } catch {}
  };

  const filteredGames = lists.filter((l) => l.listType === activeTab);
  const gameMap = new Map(GAME_CONCEPTS.map((g) => [g.id, g]));

  return (
    <div className="mt-10">
      <h2 className="text-2xl font-bold mb-4">{t("lists.title")}</h2>
      <div className="flex flex-wrap gap-2 mb-6">
        {LIST_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => setActiveTab(type)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === type
                ? "bg-[#DC7000] text-white"
                : "border border-white/15 text-gray-300 hover:border-[#DC7000]"
            }`}
          >
            {t(`lists.${type}`)}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">{t("dashboard.loading")}</p>
      ) : filteredGames.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/15 px-5 py-7 text-center text-gray-400">{t("lists.empty")}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredGames.map((item) => {
            const game = gameMap.get(item.gameId);
            if (!game) return null;
            return (
              <li key={item.id} className="rounded-xl border border-white/10 bg-black/40 p-4">
                <Link href={`/games/${game.id}`} className="block">
                  <p className="font-medium text-gray-100 hover:text-[#F29A3F]">{t(game.title)}</p>
                  <p className="mt-1 text-xs text-gray-500">{t(`genre.${game.genre}`)}</p>
                </Link>
                <button
                  onClick={() => handleRemove(game.id, activeTab)}
                  className="mt-3 text-xs text-[#DC7000] hover:text-[#F29A3F]"
                >
                  {t("lists.remove")}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-6">
        <label className="flex flex-wrap items-center gap-2 text-sm text-gray-300">
          <span>{t("lists.addGame")}</span>
          <select
            onChange={(e) => {
              if (e.target.value) {
                handleAdd(e.target.value, activeTab);
                e.target.value = "";
              }
            }}
            className="rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-white"
          >
            <option value="">{t("lists.selectGame")}</option>
            {GAME_CONCEPTS.map((game) => (
              <option key={game.id} value={game.id}>{t(game.title)}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
