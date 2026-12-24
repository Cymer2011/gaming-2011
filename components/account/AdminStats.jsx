"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function AdminStats() {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/stats", { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("admin_stats_unavailable");
        const data = await response.json();
        setStats(data.stats);
        setFailed(false);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="mt-8 text-gray-400">{t("dashboard.loading")}</p>;
  if (failed) return <p role="alert" className="mt-8 rounded-lg border border-red-400/20 p-4 text-red-300">{t("admin.error")}</p>;

  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <article className="rounded-xl border border-white/10 bg-black/40 p-6">
        <p className="text-sm text-gray-400">{t("admin.stats.totalUsers")}</p>
        <p className="mt-3 text-3xl font-bold text-[#F29A3F]">{stats?.totalUsers ?? "—"}</p>
      </article>
      <article className="rounded-xl border border-white/10 bg-black/40 p-6">
        <p className="text-sm text-gray-400">{t("admin.stats.savedGames")}</p>
        <p className="mt-3 text-3xl font-bold text-[#F29A3F]">{stats?.savedGamesCount ?? "—"}</p>
      </article>
      <article className="rounded-xl border border-white/10 bg-black/40 p-6">
        <p className="text-sm text-gray-400">{t("admin.stats.totalReviews")}</p>
        <p className="mt-3 text-3xl font-bold text-[#F29A3F]">{stats?.totalReviews ?? "—"}</p>
      </article>
      <article className="rounded-xl border border-white/10 bg-black/40 p-6">
        <p className="text-sm text-gray-400">{t("admin.stats.totalInquiries")}</p>
        <p className="mt-3 text-3xl font-bold text-[#F29A3F]">{stats?.totalInquiries ?? "—"}</p>
      </article>
    </div>
  );
}
