"use client";

import Image from "next/image";
import Link from "next/link";
import ScrollReveal from "@/components/ScrollReveal";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const projects = [
  { image: "/gaming-room.png", title: "portfolio.work1", category: "portfolio.cat.environment" },
  { image: "/gaming-comp.png", title: "portfolio.work2", category: "portfolio.cat.product" },
  { image: "/comp.png", title: "portfolio.work3", category: "portfolio.cat.interface" },
  { image: "/play.png", title: "portfolio.work4", category: "portfolio.cat.mobile" },
  { image: "/games.png", title: "portfolio.work5", category: "portfolio.cat.web" },
  { image: "/game-part.png", title: "portfolio.work6", category: "portfolio.cat.asset" },
];

export default function Portfolio() {
  const { t } = useLanguage();
  return (
    <main className="mx-auto mt-20 max-w-6xl px-6">
      <h1 className="text-center text-4xl font-bold">{t("portfolio.title")}</h1>
      <p className="mx-auto mt-4 max-w-3xl text-center text-gray-300">{t("portfolio.body")}</p>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project, index) => (
          <ScrollReveal key={project.title} as="article" delay={index * 80} className="group relative overflow-hidden rounded-xl">
            <Image src={project.image} alt={t(project.title)} width={600} height={400} className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 flex flex-col justify-end bg-black/75 p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
              <p className="text-xs uppercase tracking-widest text-[#F29A3F]">{t("projects.concept")}</p>
              <h2 className="mt-2 text-xl font-semibold">{t(project.title)}</h2>
              <p className="text-sm text-gray-300">{t(project.category)}</p>
              <Link href="/games" className="mt-4 w-fit rounded-lg border border-[#E87D0E] px-3 py-2 text-sm text-[#F29A3F] hover:bg-[#DC7000] hover:text-white">
                {t("catalog.details")}
              </Link>
            </div>
          </ScrollReveal>
        ))}
      </div>

      <div className="my-12 rounded-xl border border-white/10 bg-black/30 p-6 text-center">
        <h2 className="text-xl font-semibold">{t("portfolio.cta")}</h2>
        <Link href="/contact" className="mt-4 inline-block rounded-xl border border-[#E87D0E] px-6 py-3 text-[#E87D0E] transition-colors hover:bg-[#E87D0E] hover:text-black">
          {t("portfolio.contact")}
        </Link>
      </div>
    </main>
  );
}
