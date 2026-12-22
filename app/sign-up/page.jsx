"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function SignUp() {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    setErrors({});
    setMessage("");

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, preferredLanguage: locale }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus("error");
        setErrors(Object.fromEntries(Object.keys(data.fields || {}).map((field) => [field, t(field === "email" ? "contact.invalidEmail" : "auth.error")])));
        if (response.status === 429) {
          const retryAfter = data.retryAfter || 60;
          setMessage(t("auth.rateLimited", { seconds: retryAfter }));
          return;
        }
        const errorKey = response.status === 409
          ? "auth.emailTaken"
          : response.status === 503
            ? data.code === "database_not_configured"
              ? "auth.databaseNotConfigured"
              : data.code === "database_schema_missing"
                ? "auth.databaseSchemaMissing"
                : "auth.databaseUnavailable"
            : "auth.error";
        setMessage(t(errorKey));
        return;
      }

      setStatus("success");
      setMessage(data.message);
      window.dispatchEvent(new Event("auth:changed"));
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/dashboard";
      router.push(nextPath);
    } catch {
      setStatus("error");
      setMessage(t("auth.network"));
    }
  };

  return (
    <div className="mx-auto mt-20 max-w-md px-6">
      <h1 className="text-center text-3xl font-bold mb-6">{t("auth.signup")}</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
            <label className="block text-sm font-medium mb-1">{t("auth.name")}</label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            className="w-full rounded-lg bg-gray-100 p-3 outline-none placeholder-gray-500"
          />
          {errors.name && <p role="alert" className="text-sm text-red-400 mt-1">{errors.name}</p>}
        </div>

        <div>
            <label className="block text-sm font-medium mb-1">{t("auth.email")}</label>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            className="w-full rounded-lg bg-gray-100 p-3 outline-none placeholder-gray-500"
          />
          {errors.email && <p role="alert" className="text-sm text-red-400 mt-1">{errors.email}</p>}
        </div>

        <div>
            <label className="block text-sm font-medium mb-1">{t("auth.password")}</label>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            maxLength={128}
            required
            className="w-full rounded-lg bg-gray-100 p-3 outline-none placeholder-gray-500"
            style={{
              color: "#000000",
              caretColor: "#000000",
              WebkitTextFillColor: "#000000",
            }}
          />
          {errors.password && <p role="alert" className="text-sm text-red-400 mt-1">{errors.password}</p>}
        </div>

        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full rounded-xl bg-[#DC7000] px-6 py-3 font-semibold text-white transition-colors hover:bg-transparent hover:text-[#DC7000] disabled:opacity-60"
        >
          {status === "loading" ? t("auth.creating") : t("auth.create")}
        </button>
      </form>

      {message !== "" && (
        <p role={status === "error" ? "alert" : "status"} className={`mt-4 text-sm ${status === "success" ? "text-green-400" : "text-red-400"}`}>
          {message}
        </p>
      )}

      <p className="mt-6 text-center text-sm text-gray-400">
        {t("auth.hasAccount")}{" "}
        <Link href="/sign-in" className="text-[#E87D0E] hover:underline">
          {t("auth.signinLink")}
        </Link>
      </p>
    </div>
  );
}
