"use client";

import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function Footer() {
  const { t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#070707] py-12 text-white">
      <div className="container mx-auto grid gap-8 px-6 md:grid-cols-3">
        <div>
          <Link href="/" className="mb-4 inline-block text-3xl font-extrabold tracking-wide">GAMING</Link>
          <p className="max-w-sm text-gray-400">{t("footer.rights")}</p>
        </div>
        <div>
          <h2 className="mb-4 text-lg font-semibold">{t("footer.about")}</h2>
          <ul className="grid grid-cols-2 gap-3 text-gray-400">
            <li><Link href="/about" className="hover:text-[#E87D0E]">{t("nav.about")}</Link></li>
            <li><Link href="/games" className="hover:text-[#E87D0E]">{t("nav.games")}</Link></li>
            <li><Link href="/portfolio" className="hover:text-[#E87D0E]">{t("nav.portfolio")}</Link></li>
            <li><Link href="/news" className="hover:text-[#E87D0E]">{t("nav.news")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-lg font-semibold">{t("footer.contact")}</h2>
          <p className="mb-4 text-gray-400">{t("contact.body")}</p>
          <Link href="/contact" className="font-medium text-[#F29A3F] hover:text-white">{t("nav.contact")}</Link>
        </div>
      </div>
      <p className="mt-8 text-center text-sm text-gray-500">{t("footer.copyright", { year })}</p>
    </footer>
  );
}
