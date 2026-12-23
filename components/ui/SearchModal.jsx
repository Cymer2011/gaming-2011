"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { GAME_CONCEPTS } from "@/lib/catalog";

export default function SearchModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredGames = query
    ? GAME_CONCEPTS.filter((g) =>
        g.title.toLowerCase().includes(query.toLowerCase()) ||
        g.description.toLowerCase().includes(query.toLowerCase()) ||
        g.genre.toLowerCase().includes(query.toLowerCase())
      )
    : GAME_CONCEPTS;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center bg-black/80 p-6 pt-20" onClick={() => setIsOpen(false)}>
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111] p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-white/10 pb-3">
          <Search className="text-gray-400" size={20} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games..."
            className="flex-1 bg-transparent text-white outline-none placeholder-gray-500"
            autoFocus
          />
          <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <ul className="mt-3 max-h-64 overflow-y-auto space-y-1">
          {filteredGames.length ? (
            filteredGames.map((game) => (
              <li key={game.id}>
                <Link
                  href={`/games/${game.id}`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/5 transition-colors"
                >
                  <span className="text-sm text-[#F29A3F]">{game.genre}</span>
                  <span className="text-sm text-gray-200">{game.title}</span>
                </Link>
              </li>
            ))
          ) : (
            <li className="px-3 py-4 text-sm text-gray-400">No results found.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
