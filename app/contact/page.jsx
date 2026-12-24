"use client";
import { useState } from "react";
import ScrollReveal from "@/components/ScrollReveal";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const ContactPage = () => {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: "", email: "", message: "", category: "co-dev", budgetRange: "not-specified", timeline: "flexible" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setMessage("");

    const nextErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = t("contact.invalidName");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) nextErrors.email = t("contact.invalidEmail");
    if (form.message.trim().length < 10) nextErrors.message = t("contact.invalidMessage");
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      setStatus("error");
      return;
    }

    setStatus("loading");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, name: form.name.trim(), email: form.email.trim(), message: form.message.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus("error");
        const fieldErrors = data.fields || {};
        setErrors({
          ...(fieldErrors.name ? { name: t("contact.invalidName") } : {}),
          ...(fieldErrors.email ? { email: t("contact.invalidEmail") } : {}),
          ...(fieldErrors.message ? { message: t("contact.invalidMessage") } : {}),
        });
        if (!Object.keys(fieldErrors).length) setMessage(t("contact.error"));
        return;
      }

      setStatus("success");
      setMessage(t("contact.success"));
      setForm({ name: "", email: "", message: "", category: "co-dev", budgetRange: "not-specified", timeline: "flexible" });
    } catch {
      setStatus("error");
      setMessage(t("contact.error"));
    }
  };

  return (
    <ScrollReveal className="mx-auto mt-20 max-w-xl px-6">
      <h1 className="text-center text-4xl font-bold">{t("contact.title")}</h1>
      <p className="mt-4 text-center text-gray-300">
        {t("contact.body")}
      </p>

      <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-4">
        <label className="block">
          <span className="mb-2 block text-sm text-gray-300">{t("contact.inquiryType")}</span>
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            className="w-full rounded-lg border border-white/10 bg-[#17100a] p-3 text-white outline-none focus:border-[#DC7000]"
          >
            {["playtest", "co-dev", "publishing", "art"].map((category) => <option key={category} value={category}>{t(`inquiry.category.${category}`)}</option>)}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">{t("contact.budget")}</span>
            <select name="budgetRange" value={form.budgetRange} onChange={handleChange} className="w-full rounded-lg border border-white/10 bg-[#17100a] p-3 text-white outline-none focus:border-[#DC7000]">
              {["not-specified", "under-5k", "5k-15k", "15k-50k", "50k-plus"].map((range) => <option key={range} value={range}>{t(`inquiry.budget.${range}`)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">{t("contact.timeline")}</span>
            <select name="timeline" value={form.timeline} onChange={handleChange} className="w-full rounded-lg border border-white/10 bg-[#17100a] p-3 text-white outline-none focus:border-[#DC7000]">
              {["flexible", "1-3-months", "3-6-months", "6-plus-months"].map((range) => <option key={range} value={range}>{t(`inquiry.timeline.${range}`)}</option>)}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="sr-only">{t("contact.name")}</span>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder={t("contact.name")}
            autoComplete="name"
            maxLength={80}
            aria-invalid={Boolean(errors.name)}
            required
            className="w-full rounded-lg bg-gray-100 p-3 text-gray-900 outline-none placeholder-gray-500"
          />
        </label>
        {errors.name && <p className="text-sm text-red-400">{errors.name}</p>}

        <label className="block">
          <span className="sr-only">{t("contact.email")}</span>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder={t("contact.email")}
            autoComplete="email"
            maxLength={254}
            aria-invalid={Boolean(errors.email)}
            required
            className="w-full rounded-lg bg-gray-100 p-3 text-gray-900 outline-none placeholder-gray-500"
          />
        </label>
        {errors.email && <p className="text-sm text-red-400">{errors.email}</p>}

        <label className="block">
          <span className="sr-only">{t("contact.message")}</span>
          <textarea
            name="message"
            value={form.message}
            onChange={handleChange}
            placeholder={t("contact.message")}
            rows={5}
            minLength={10}
            maxLength={5000}
            aria-invalid={Boolean(errors.message)}
            required
            className="w-full rounded-lg bg-gray-100 p-3 text-gray-900 outline-none placeholder-gray-500"
          />
        </label>
        {errors.message && <p className="text-sm text-red-400">{errors.message}</p>}

        <button
          type="submit"
          disabled={status === "loading"}
          className="rounded-xl bg-[#DC7000] px-6 py-3 font-semibold text-white transition-colors hover:bg-transparent hover:text-[#DC7000] disabled:opacity-60"
        >
          {status === "loading" ? t("contact.sending") : t("contact.submit")}
        </button>
      </form>

      {message !== "" && (
        <p role={status === "error" ? "alert" : "status"} className={`mt-4 text-sm ${status === "success" ? "text-green-400" : "text-red-400"}`}>
          {message}
        </p>
      )}
    </ScrollReveal>
  );
};

export default ContactPage;
