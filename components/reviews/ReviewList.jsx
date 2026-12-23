"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import StarRating from "./StarRating";
import LocalizedDate from "@/components/i18n/LocalizedDate";

export default function ReviewList({ gameSlug }) {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setIsAdmin(!!d?.user?.isAdmin))
      .catch(() => setIsAdmin(false));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/games/${encodeURIComponent(gameSlug)}/reviews`, { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("reviews_load_failed");
        const data = await response.json();
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setLoading(false);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setFailed(true);
        setLoading(false);
      });
    return () => controller.abort();
  }, [gameSlug]);

  const averageRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
  const ratingCount = reviews.length;

  const deleteReview = async (reviewId) => {
    setDeleting(reviewId);
    try {
      const response = await fetch("/api/account/reviews", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId }),
      });
      if (!response.ok) throw new Error("review_delete_failed");
      setReviews((current) => current.filter((r) => r.id !== reviewId));
    } catch {
      // Error handled by toast or inline message
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <p className="text-sm text-gray-400">{t("dashboard.loading")}</p>;
  if (failed) return <p role="alert" className="text-sm text-red-300">{t("reviews.loadError")}</p>;
  if (!reviews.length) return <p className="text-sm text-gray-400">{t("reviews.noReviews")}</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 text-sm">
        <StarRating rating={averageRating} showAverage className="text-lg" />
        <span className="font-semibold">{averageRating.toFixed(1)}</span>
        <span className="text-gray-500">({ratingCount} {t("reviews.reviewCount")})</span>
      </div>
      <ul className="space-y-4">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-xl border border-white/10 bg-black/30 p-4">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-1">
                <StarRating rating={review.rating} showAverage className="text-sm" />
              </div>
              {isAdmin && (
                <button
                  onClick={() => void deleteReview(review.id)}
                  disabled={deleting === review.id}
                  className="text-xs text-[#DC7000] hover:text-[#F29A3F] disabled:opacity-50"
                >
                  {t("reviews.delete")}
                </button>
              )}
            </div>
            <p className="text-sm leading-6 text-gray-300 whitespace-pre-wrap">{review.comment}</p>
            <p className="mt-2 text-xs text-gray-500">
              <LocalizedDate value={review.createdAt} />
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
