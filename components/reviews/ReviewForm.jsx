"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import StarRating from "./StarRating";

export default function ReviewForm({ gameSlug }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!rating || rating < 1 || rating > 5) {
      setStatus("error");
      setMessage(t("reviews.invalidRating"));
      return;
    }
    if (comment.trim().length < 5) {
      setStatus("error");
      setMessage(t("reviews.invalidComment"));
      return;
    }

    setStatus("saving");
    setMessage("");

    try {
      const response = await fetch("/api/account/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ gameSlug, rating, comment: comment.trim() }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus("error");
        setMessage(data.error || t("reviews.error"));
        return;
      }

      setStatus("saved");
      setMessage(t("reviews.success"));
      window.dispatchEvent(new Event("auth:changed"));
      router.refresh();
    } catch {
      setStatus("error");
      setMessage(t("reviews.error"));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <StarRating rating={rating} onRatingSelect={setRating} />
      </div>
      <div>
        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          rows={4}
          placeholder={t("reviews.reviewPlaceholder")}
          className="w-full rounded-lg border border-white/15 bg-[#0b0907] px-4 py-3 text-sm text-white outline-none focus:border-[#DC7000] disabled:opacity-60"
          disabled={status === "saving"}
          maxLength={1000}
        />
      </div>
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={status === "saving" || !rating}
          className="flex-1 rounded-lg bg-[#DC7000] px-4 py-2 font-semibold text-white transition hover:bg-[#F08016] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {status === "saving" ? t("reviews.submitting") : t("reviews.submit")}
        </button>
        <button
          type="button"
          onClick={() => { setComment(""); setRating(0); setStatus("idle"); setMessage(""); }}
          className="rounded-lg border border-white/15 px-4 py-2 font-semibold text-gray-300 hover:text-white transition-colors"
        >
          {t("reviews.clear")}
        </button>
      </div>
      {message && <p role={status === "error" ? "alert" : "status"} className={`text-sm ${status === "error" ? "text-red-400" : "text-green-400"}`}>{message}</p>}
    </form>
  );
}
