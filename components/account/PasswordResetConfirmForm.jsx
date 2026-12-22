"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function PasswordResetConfirmForm({ token }) {
  const { t } = useLanguage();
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    try {
      const response = await fetch("/api/auth/password-reset/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error("reset_confirm_failed");
      setStatus("success");
      setMessage(data.message || t("passwordReset.confirmSuccess"));
      setPassword("");
    } catch {
      setStatus("error");
      setMessage(t("passwordReset.invalidLink"));
    }
  };
  return <section className="rounded-2xl border border-white/10 bg-black/40 p-7">
    <h1 className="text-3xl font-bold">{t("passwordReset.confirmTitle")}</h1>
    {!token ? <p role="alert" className="mt-4 text-red-400">{t("passwordReset.invalidLink")}</p> : <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm text-gray-300">{t("auth.password")}<input type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-lg bg-gray-100 p-3 text-gray-900" /></label>
      <button disabled={status === "loading"} className="w-full rounded-lg bg-[#DC7000] px-4 py-3 font-semibold disabled:opacity-60">{status === "loading" ? t("passwordReset.sending") : t("passwordReset.confirmAction")}</button>
    </form>}
    {message && <p role={status === "error" ? "alert" : "status"} className={`mt-4 text-sm ${status === "error" ? "text-red-400" : "text-green-400"}`}>{message}</p>}
    <Link href="/sign-in" className="mt-5 inline-block text-sm text-[#F29A3F] hover:text-white">{t("passwordReset.backToSignIn")}</Link>
  </section>;
}
