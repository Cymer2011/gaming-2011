"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function UnsubscribeForm({ token }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const unsubscribe = async () => {
    setStatus("loading");
    try {
      const response = await fetch("/api/subscribe/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const data = await response.json();
      if (!response.ok) throw new Error("unsubscribe_failed");
      setStatus("success");
      setMessage(data.unsubscribed ? t("newsletter.unsubscribed") : t("newsletter.alreadyUnsubscribed"));
    } catch {
      setStatus("error");
      setMessage(t("newsletter.unsubscribeError"));
    }
  };
  return <section className="rounded-2xl border border-white/10 bg-black/40 p-7">
    <h1 className="text-3xl font-bold">{t("newsletter.unsubscribeTitle")}</h1>
    <p className="mt-3 text-sm text-gray-400">{t("newsletter.unsubscribeBody")}</p>
    {token && <button disabled={status === "loading" || status === "success"} onClick={unsubscribe} className="mt-6 rounded-lg bg-[#DC7000] px-5 py-3 font-semibold disabled:opacity-60">{status === "loading" ? t("passwordReset.sending") : t("newsletter.unsubscribeAction")}</button>}
    {!token && <p role="alert" className="mt-5 text-red-400">{t("newsletter.unsubscribeError")}</p>}
    {message && <p role={status === "error" ? "alert" : "status"} className={`mt-4 text-sm ${status === "error" ? "text-red-400" : "text-green-400"}`}>{message}</p>}
    <Link href="/" className="mt-5 inline-block text-sm text-[#F29A3F] hover:text-white">{t("error.home")}</Link>
  </section>;
}
