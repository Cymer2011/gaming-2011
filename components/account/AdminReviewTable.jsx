"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import StarRating from "@/components/reviews/StarRating";
import LocalizedDate from "@/components/i18n/LocalizedDate";

export default function AdminReviewTable() {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState("");

  const load = async (signal) => {
    try {
      const response = await fetch("/api/admin/reviews", { credentials: "include", cache: "no-store", signal });
      if (!response.ok) throw new Error("admin_reviews_unavailable");
      const data = await response.json();
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setFailed(false);
    } catch (error) {
      if (error.name !== "AbortError") setFailed(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);

  const deleteReview = async (reviewId) => {
    setPending(reviewId);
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
      setFailed(true);
    } finally {
      setPending("");
    }
  };

  if (loading) return <p className="mt-8 text-gray-400">{t("dashboard.loading")}</p>;
  if (failed && !reviews.length) return <p role="alert" className="mt-8 rounded-lg border border-red-400/20 p-4 text-red-300">{t("admin.error")}</p>;
  if (!reviews.length) return <p className="mt-8 rounded-xl border border-dashed border-white/15 p-8 text-center text-gray-400">{t("admin.empty")}</p>;

  return (
    <ul className="mt-8 space-y-4">
      {reviews.map((review) => (
        <li key={review.id} className="rounded-xl border border-white/10 bg-black/40 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <StarRating rating={review.rating} showAverage className="text-sm" />
                <span className="text-xs text-gray-500">{review.gameSlug}</span>
              </div>
              <p className="text-sm text-gray-300 whitespace-pre-wrap">{review.comment}</p>
              <p className="mt-2 text-xs text-gray-500">
                <LocalizedDate value={review.createdAt} />
              </p>
            </div>
            <button
              onClick={() => void deleteReview(review.id)}
              disabled={pending === review.id}
              className="rounded-lg border border-red-400/50 px-3 py-1.5 text-sm text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-50"
            >
              {t("reviews.delete")}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
