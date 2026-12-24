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
          <ScrollReveal key={game.id} delay={index * 80} className="flex flex-col items-center">
            <article className="w-full max-w-[260px] overflow-hidden rounded-xl border border-white/10 bg-[#120d09]">
              <Link href={`/games?concept=${game.id}`} className="block rounded-xl focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E87D0E]">
                <Image
                  src={game.image}
                  alt={t(game.title)}
                  width={260}
                  height={260}
                  className="aspect-square w-full object-cover transition-all duration-300 hover:brightness-90"
                />
              </Link>
              <div className="space-y-3 p-3">
                <h3 className="min-h-10 text-sm font-semibold leading-5 text-white">{t(game.title)}</h3>
                <div className="border-t border-white/10 pt-3">
                  <SavedGameButton
                    gameId={game.id}
                    titleKey={game.title}
                    className="max-w-full whitespace-normal px-2.5 py-1.5 text-left text-xs leading-4"
                  />
                </div>
              </div>
            </article>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
};

export default Games;
