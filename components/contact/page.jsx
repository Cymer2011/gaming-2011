"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function Contact() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setStatus("error");
      setMessage(t("newsletter.invalid"));
      return;
    }

    setStatus("loading");
    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (response.status === 409) {
        setStatus("error");
        setMessage(t("newsletter.exists"));
        return;
      }
      if (!response.ok) throw new Error("subscribe_failed");
      setStatus("success");
      setMessage(t("newsletter.success"));
      setEmail("");
    } catch {
      setStatus("error");
      setMessage(t("newsletter.error"));
    }
  };

  return (
    <section aria-labelledby="newsletter-title">
      <div className="mt-10 flex flex-col gap-6 rounded-xl bg-[#1C140F] p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div className="max-w-xl">
          <h2 id="newsletter-title" className="text-2xl font-bold">{t("newsletter.title")}</h2>
          <p className="mt-2 text-gray-400">{t("newsletter.body")}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex w-full max-w-sm items-center rounded-lg bg-gray-100 p-2.5">
          <label className="sr-only" htmlFor="newsletter-email">{t("contact.email")}</label>
          <input
            id="newsletter-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t("contact.email")}
            maxLength={254}
            required
            className="min-w-0 flex-grow bg-transparent p-2 text-gray-800 outline-none placeholder-gray-400"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="ml-2 shrink-0 rounded-lg bg-orange-600 px-4 py-2 text-white transition-colors hover:bg-orange-700 disabled:opacity-60"
          >
            {status === "loading" ? t("newsletter.sending") : t("newsletter.submit")}
          </button>
        </form>
      </div>
      {message && (
        <p role={status === "error" ? "alert" : "status"} className={`mt-3 text-sm ${status === "success" ? "text-green-400" : "text-red-400"}`}>
          {message}
        </p>
      )}
    </section>
  );
}
