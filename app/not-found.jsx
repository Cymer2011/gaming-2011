"use client";

import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-6 py-20 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#F29A3F]">404</p>
      <h1 className="mt-3 text-4xl font-bold">{t("error.notFoundTitle")}</h1>
      <p className="mt-4 max-w-xl text-gray-300">{t("error.notFoundBody")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-lg bg-[#DC7000] px-5 py-3 font-semibold text-white hover:bg-[#F08016]">{t("error.home")}</Link>
        <Link href="/contact" className="rounded-lg border border-[#DC7000] px-5 py-3 font-semibold text-[#F29A3F] hover:bg-[#DC7000] hover:text-white">{t("error.contact")}</Link>
      </div>
    </main>
  );
}
