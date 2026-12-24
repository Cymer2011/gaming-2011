"use client";

import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const ADMIN_ROUTES = [
  { href: "/admin", label: "admin.nav.overview" },
  { href: "/admin/stats", label: "admin.nav.stats" },
  { href: "/admin/inquiries", label: "admin.nav.inquiries" },
  { href: "/admin/reviews", label: "admin.nav.reviews" },
  { href: "/admin/games", label: "admin.nav.games" },
  { href: "/admin/devlogs", label: "admin.nav.devlogs" },
  { href: "/admin/playtests", label: "admin.nav.playtests" },
];

export default function AdminNav({ current = "/admin" }) {
  const { t } = useLanguage();
  return (
    <nav aria-label={t("admin.kicker")} className="mb-8 flex flex-wrap gap-2 border-b border-white/10 pb-4">
      {ADMIN_ROUTES.map((item) => {
        const active = current === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
              active
                ? "bg-[#DC7000] text-white"
                : "border border-white/15 bg-black/30 text-gray-300 hover:border-[#DC7000] hover:text-white"
            }`}
          >
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}
