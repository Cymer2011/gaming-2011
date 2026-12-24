"use client";

import Image from "next/image";
import React from "react";
import Link from "next/link";
import ScrollReveal from "@/components/ScrollReveal";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import SavedGameButton from "@/components/account/SavedGameButton";

const trendingGames = [
  { image: "/cyberpunk.jpg", title: "game.cyber.title", id: "cyberpunk" },
  { image: "/minecraft.jpg", title: "game.block.title", id: "block" },
  { image: "/ghost.jpg", title: "game.ghost.title", id: "ghost" },
  { image: "/baku.jpg", title: "game.racer.title", id: "racer" },
];

const Games = () => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{t("trending.title")}</h2>
        <Link href="/games" className="bg-gray-900 border text-md border-gray-900 transition-all duration-500 hover:bg-transparent hover:border-white p-2 hover:text-[#E87D0E] px-6 rounded-xl">
          {t("trending.all")}
        </Link>
      </div>
      <p className="text-sm text-gray-400">{t("trending.note")}</p>
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {trendingGames.map((game, index) => (
          <ScrollReveal key={game.id} delay={index * 80} className="group relative flex flex-col items-center gap-4">
            <div className="relative w-full max-w-[260px]">
              <Link href={`/games?concept=${game.id}`} className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E87D0E]">
                <Image
                  src={game.image}
                  alt={t(game.title)}
                  width={260}
                  height={260}
                  className="h-52 w-full rounded-lg object-cover transition-all duration-500 group-hover:brightness-75"
                />
                <span className="absolute inset-x-2 bottom-2 rounded bg-black/75 p-2 text-center text-xs opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  {t(game.title)}
                </span>
              </Link>
              <div className="absolute right-2 top-2">
                <SavedGameButton gameId={game.id} titleKey={game.title} />
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
};

export default Games;
