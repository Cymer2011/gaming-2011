"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import Translate from "@/components/i18n/Translate";
import ReviewForm from "@/components/reviews/ReviewForm";
import ReviewList from "@/components/reviews/ReviewList";
import SavedGameButton from "@/components/account/SavedGameButton";

export default function GameDetailClient({ slug, game }) {
  const { t } = useLanguage();
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!game) return;
    fetch("/api/auth/me", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setUser(data?.user || null))
      .catch(() => setUser(null));
  }, [game]);

  if (!game) {
    return (
      <main className="mx-auto min-h-[calc(100dvh-88px)] max-w-6xl px-6 py-14 text-center text-white">
        <h1 className="text-4xl font-bold">{t("games.notFoundTitle")}</h1>
        <p className="mt-4 text-gray-400">{t("games.notFoundBody")}</p>
        <Link
          href="/games"
          className="mt-6 inline-block rounded-lg border border-[#DC7000] bg-[#DC7000] px-6 py-3 text-white transition-colors hover:bg-transparent hover:text-[#DC7000]"
        >
          {t("games.backToCatalog")}
        </Link>
      </main>
    );
  }

  const titleText = game.titleKey ? t(game.titleKey) : game.title;
  const descriptionText = game.descriptionKey ? t(game.descriptionKey) : game.description;
  const genreText = t(`genre.${game.genre}`);
  const platformIds = Array.isArray(game.platformIds) ? game.platformIds : [];

  return (
    <main className="mx-auto min-h-[calc(100dvh-88px)] max-w-6xl px-4 py-12 text-white sm:px-6 sm:py-14">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link
          href="/games"
          className="inline-block rounded-lg border border-white/15 px-4 py-2 text-sm text-[#F29A3F] transition-colors hover:border-[#DC7000] hover:text-white"
        >
          <Translate id="nav.games" />
        </Link>
        <Link
          href={`/devlogs?game=${encodeURIComponent(slug)}`}
          className="inline-block rounded-lg border border-white/15 px-4 py-2 text-sm text-gray-300 transition-colors hover:border-[#DC7000] hover:text-white"
        >
          <Translate id="nav.devlogs" />
        </Link>
      </div>

      <article className="overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-5 shadow-2xl sm:p-6 md:p-10">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            {game.image && (
              <div className="relative mb-6 aspect-video overflow-hidden rounded-xl border border-white/10 bg-black/30">
                <Image
                  src={game.image}
                  alt={titleText}
                  fill
                  unoptimized={String(game.image).startsWith("data:")}
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>
            )}
            {game.youtubeTrailer && (
              <div className="mb-6 aspect-video overflow-hidden rounded-xl border border-white/10 bg-black/30">
                <iframe
                  src={game.youtubeTrailer}
                  title={`${titleText} trailer`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5 md:col-span-5">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#F29A3F]">{genreText}</p>
              <h1 className="mt-2 text-3xl font-bold">{titleText}</h1>
              <p className="mt-4 leading-7 text-gray-300">{descriptionText}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <h2 className="mb-2 text-sm font-semibold text-gray-200"><Translate id="catalog.engine" /></h2>
              <p className="text-sm text-gray-400">{game.engine}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <h2 className="mb-3 text-sm font-semibold text-gray-200"><Translate id="catalog.platforms" /></h2>
              <ul className="flex flex-wrap gap-2">
                {platformIds.map((platform) => (
                  <li key={platform} className="rounded-full border border-white/10 px-3 py-1 text-xs text-gray-300">
                    {t(`platform.${platform}`)}
                  </li>
                ))}
              </ul>
            </div>

            {game.systemRequirements && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                <h2 className="mb-3 text-sm font-semibold text-gray-200">{t("games.systemRequirements")}</h2>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-gray-400">{t("games.minimum")}</p>
                    <p className="text-sm text-gray-300">{game.systemRequirements.minimum}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-400">{t("games.recommended")}</p>
                    <p className="text-sm text-gray-300">{game.systemRequirements.recommended}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-auto">
              <SavedGameButton gameId={game.id} titleKey={game.titleKey || game.title} />
            </div>
          </div>
        </div>

        <section className="mt-10 border-t border-white/10 pt-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold"><Translate id="reviews.title" /></h2>
              <p className="mt-1 text-sm text-gray-400"><Translate id="reviews.body" /></p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-3 text-lg font-semibold"><Translate id="reviews.yourRating" /></h3>
              {user ? (
                <ReviewForm gameSlug={slug} />
              ) : (
                <p className="text-sm text-gray-400"><Translate id="reviews.signInToReview" /></p>
              )}
            </div>
            <div>
              <ReviewList gameSlug={slug} />
            </div>
          </div>
        </section>
      </article>

      <div className="mt-12 text-center">
        <Link
          href="/contact"
          className="inline-block rounded-lg border border-[#DC7000] bg-[#DC7000] px-6 py-3 text-white transition-colors hover:bg-transparent hover:text-[#DC7000]"
        >
          <Translate id="catalog.inquire" />
        </Link>
      </div>
    </main>
  );
}
