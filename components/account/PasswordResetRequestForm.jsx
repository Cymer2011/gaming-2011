"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function PasswordResetRequestForm() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/auth/password-reset/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await response.json();
      if (!response.ok) throw new Error("reset_request_failed");
      setStatus("success");
      setMessage(data.message || t("passwordReset.requestSuccess"));
    } catch {
      setStatus("error");
      setMessage(t("passwordReset.error"));
    }
  };
  return <section className="rounded-2xl border border-white/10 bg-black/40 p-7">
    <h1 className="text-3xl font-bold">{t("passwordReset.requestTitle")}</h1>
    <p className="mt-3 text-sm text-gray-400">{t("passwordReset.requestBody")}</p>
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm text-gray-300">{t("auth.email")}<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-lg bg-gray-100 p-3 text-gray-900" /></label>
      <button disabled={status === "loading"} className="w-full rounded-lg bg-[#DC7000] px-4 py-3 font-semibold disabled:opacity-60">{status === "loading" ? t("passwordReset.sending") : t("passwordReset.requestAction")}</button>
    </form>
    {message && <p role={status === "error" ? "alert" : "status"} className={`mt-4 text-sm ${status === "error" ? "text-red-400" : "text-green-400"}`}>{message}</p>}
    <Link href="/sign-in" className="mt-5 inline-block text-sm text-[#F29A3F] hover:text-white">{t("passwordReset.backToSignIn")}</Link>
  </section>;
}
