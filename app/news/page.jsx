"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import ScrollReveal from "@/components/ScrollReveal";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const posts = [
  { id: 1, title: "news.article1", body: "news.article1Body", image: "/mountain.png" },
  { id: 2, title: "news.article2", body: "news.article2Body", image: "/cyberpunk.jpg" },
  { id: 3, title: "news.article3", body: "news.article3Body", image: "/play.png" },
];

export default function News() {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!selected) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selected]);

  return (
    <main className="mx-auto mt-20 max-w-5xl px-6">
      <h1 className="text-center text-4xl font-bold">{t("news.title")}</h1>
      <p className="mt-4 text-center text-gray-300">{t("news.body")}</p>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {posts.map((post, index) => (
          <ScrollReveal key={post.id} delay={index * 80}>
            <button
              onClick={() => setSelected(post)}
              aria-label={`${t("news.read")}: ${t(post.title)}`}
              className="group h-full w-full overflow-hidden rounded-xl border border-white/10 text-left transition-colors hover:border-[#E87D0E]"
            >
              <Image src={post.image} alt="" width={600} height={400} className="h-48 w-full object-cover transition-opacity duration-500 group-hover:opacity-80" />
              <div className="p-4">
                <h2 className="text-lg font-semibold">{t(post.title)}</h2>
                <p className="mt-2 text-sm text-gray-400">{t(post.body)}</p>
              </div>
            </button>
          </ScrollReveal>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-6" onClick={() => setSelected(null)} role="presentation">
          <section
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-white/10 bg-[#1C140F] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-dialog-title"
          >
            <h2 id="news-dialog-title" className="text-2xl font-bold">{t(selected.title)}</h2>
            <p className="mt-4 leading-7 text-gray-300">{t(selected.body)}</p>
            <button onClick={() => setSelected(null)} className="mt-6 rounded-lg bg-[#DC7000] px-4 py-2 text-white transition-colors hover:bg-[#F08016]">
              {t("news.close")}
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
