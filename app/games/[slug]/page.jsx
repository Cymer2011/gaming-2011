"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import Translate from "@/components/i18n/Translate";
import { GAME_CONCEPTS } from "@/lib/catalog";
import StarRating from "@/components/reviews/StarRating";
import ReviewForm from "@/components/reviews/ReviewForm";
import ReviewList from "@/components/reviews/ReviewList";
import SavedGameButton from "@/components/account/SavedGameButton";

export default function GameDetailPage({ params }) {
  const { slug } = params;
  const { t } = useLanguage();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const game = GAME_CONCEPTS.find((g) => g.id === slug);

  useEffect(() => {
    if (!game) return;
    fetch("/api/auth/me", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        setUser(data?.user || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [game]);

  if (!game) {
    return (
      <main className="mx-auto min-h-[calc(100dvh-88px)] max-w-6xl px-6 py-14 text-white text-center">
        <h1 className="text-4xl font-bold">Game Not Found</h1>
        <p className="mt-4 text-gray-400">The game you are looking for does not exist.</p>
        <Link href="/games" className="mt-6 inline-block rounded-lg border border-[#DC7000] bg-[#DC7000] px-6 py-3 text-white hover:bg-transparent hover:text-[#DC7000] transition-colors">
          Back to Games
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[calc(100dvh-88px)] max-w-6xl px-6 py-14 text-white">
      <Link href="/games" className="inline-block mb-6 rounded-lg border border-white/15 px-4 py-2 text-sm text-[#F29A3F] hover:border-[#DC7000] hover:text-white transition-colors">
        <Translate id="nav.games" />
      </Link>

      <article className="rounded-2xl border border-white/10 bg-black/40 p-6 md:p-10 shadow-2xl overflow-hidden">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            {game.image && (
              <div className="mb-6 aspect-video rounded-xl overflow-hidden border border-white/10 bg-black/30 relative">
                <Image src={game.image} alt={t(game.title)} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
              </div>
            )}
            {game.youtubeTrailer && (
              <div className="mb-6 aspect-video rounded-xl overflow-hidden border border-white/10 bg-black/30">
                <iframe
                  src={game.youtubeTrailer}
                  title={`${t(game.title)} trailer`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
          </div>

          <div className="md:col-span-5 flex flex-col gap-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#F29A3F]">{game.genre}</p>
              <h1 className="mt-2 text-3xl font-bold">{t(game.title)}</h1>
              <p className="mt-4 leading-7 text-gray-300">{t(game.description)}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <h3 className="text-sm font-semibold text-gray-200 mb-3"><Translate id="catalog.engine" /></h3>
              <p className="text-sm text-gray-400">{game.engine}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <h3 className="text-sm font-semibold text-gray-200 mb-3"><Translate id="catalog.platforms" /></h3>
              <ul className="flex flex-wrap gap-2">
                {game.platforms.map((platform) => (
                  <li key={platform} className="rounded-full border border-white/10 px-3 py-1 text-xs text-gray-300">
                    {platform}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <h3 className="text-sm font-semibold text-gray-200 mb-3">System Requirements</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-medium text-gray-400">Minimum</p>
                  <p className="text-sm text-gray-300">{game.systemRequirements.minimum}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-400">Recommended</p>
                  <p className="text-sm text-gray-300">{game.systemRequirements.recommended}</p>
                </div>
              </div>
            </div>

            <div className="mt-auto">
              <SavedGameButton gameId={game.id} titleKey={game.title} />
            </div>
          </div>
        </div>

        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold"><Translate id="reviews.title" /></h2>
              <p className="mt-1 text-sm text-gray-400"><Translate id="reviews.body" /></p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-lg font-semibold mb-3"><Translate id="reviews.yourRating" /></h3>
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
