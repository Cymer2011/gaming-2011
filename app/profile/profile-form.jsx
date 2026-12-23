"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export default function ProfileForm({ user }) {
  const { locale, languages, setLocale, t } = useLanguage();
  const router = useRouter();
  const [name, setName] = useState(user.name || "");
  const [avatar, setAvatar] = useState(user.avatar || "");
  const [avatarUrlInput, setAvatarUrlInput] = useState(user.avatar || "");
  const [avatarPreview, setAvatarPreview] = useState(user.avatar || null);
  const [uploading, setUploading] = useState(false);
  const [preferredPlatform, setPreferredPlatform] = useState(user.preferredPlatform || "pc");
  const [preferredLanguage, setPreferredLanguage] = useState(user.preferredLanguage || locale);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  useEffect(() => setAvatarFailed(false), [avatar]);

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage(t("profile.invalidFileType"));
      setStatus("error");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage(t("profile.fileTooLarge"));
      setStatus("error");
      return;
    }
    setAvatarPreview(URL.createObjectURL(file));
    setUploading(true);
    setMessage("");

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const response = await fetch("/api/account/avatar", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus("error");
        setMessage(data.error || t("profile.error"));
        setUploading(false);
        return;
      }

      setAvatar(data.user.avatar || "");
      setAvatarUrlInput(data.user.avatar || "");
      setAvatarPreview(data.user.avatar || null);
      setLocale(data.user.preferredLanguage || "en");
      setStatus("saved");
      setMessage(t("profile.success"));
      window.dispatchEvent(new Event("auth:changed"));
      router.refresh();
    } catch {
      setStatus("error");
      setMessage(t("profile.error"));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("saving");
    setMessage("");

    try {
      const response = await fetch("/api/auth/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, avatar: avatarUrlInput.trim() || null, preferredPlatform, preferredLanguage }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus("error");
        setMessage(t("profile.error"));
        return;
      }

      setName(data.user.name);
      setAvatar(data.user.avatar || "");
      setAvatarUrlInput(data.user.avatar || "");
      setAvatarPreview(data.user.avatar || null);
      setPreferredPlatform(data.user.preferredPlatform || "pc");
      setPreferredLanguage(data.user.preferredLanguage || "en");
      setLocale(data.user.preferredLanguage || "en");
      setStatus("saved");
      setMessage(t("profile.success"));
      window.dispatchEvent(new Event("auth:changed"));
      router.refresh();
    } catch {
      setStatus("error");
      setMessage(t("profile.error"));
    }
  };

  const initial = (name.trim() || user.email || "U").charAt(0).toUpperCase();

  return (
    <section className="grid gap-8 rounded-2xl border border-white/10 bg-black/40 p-6 shadow-2xl md:grid-cols-[240px_1fr] md:p-9">
      <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center">
        {avatarPreview && !avatarFailed ? (
          <Image
            src={avatarPreview}
            alt={`${name || user.email} avatar`}
            width={112}
            height={112}
            unoptimized
            className="h-28 w-28 rounded-full border-2 border-[#DC7000] object-cover"
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
          />
        ) : (
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#DC7000] bg-[#DC7000]/20 text-4xl font-bold text-[#F29A3F]">
            {initial}
          </div>
        )}
        <h2 className="mt-5 text-xl font-semibold">{name.trim() || user.email.split("@")[0]}</h2>
        <p className="mt-1 break-all text-sm text-gray-400">{user.email}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">{t("profile.details")}</h2>
          <p className="mt-1 text-sm text-gray-400">{t("profile.emailNote")}</p>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-200">{t("profile.display")}</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={2}
            maxLength={60}
            required
            className="w-full rounded-lg border border-white/15 bg-black/50 px-4 py-3 text-white outline-none transition placeholder:text-gray-500 focus:border-[#DC7000]"
            placeholder={t("contact.name")}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-200">{t("profile.platform")}</span>
          <select
            value={preferredPlatform}
            onChange={(event) => setPreferredPlatform(event.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#111] px-4 py-3 text-white outline-none focus:border-[#DC7000]"
          >
            {["pc", "mobile", "webgl", "console"].map((platform) => (
              <option key={platform} value={platform}>{t(`platform.${platform}`)}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-200">{t("profile.language")}</span>
          <select
            value={preferredLanguage}
            onChange={(event) => setPreferredLanguage(event.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#111] px-4 py-3 text-white outline-none focus:border-[#DC7000]"
          >
            {languages.map((language) => (
              <option key={language.code} value={language.code}>{language.name}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-200">{t("profile.avatar")}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            disabled={uploading}
            className="w-full rounded-lg border border-white/15 bg-black/50 px-4 py-3 text-white outline-none transition focus:border-[#DC7000] disabled:opacity-60"
          />
          <span className="mt-2 block text-xs text-gray-500">{t("profile.avatarHint")}</span>
          <input
            type="url"
            value={avatarUrlInput}
            onChange={(event) => {
              setAvatarUrlInput(event.target.value);
              setAvatarPreview(event.target.value || null);
            }}
            maxLength={2048}
            className="mt-3 w-full rounded-lg border border-white/15 bg-black/50 px-4 py-3 text-white outline-none transition placeholder:text-gray-500 focus:border-[#DC7000]"
            placeholder="https://…"
          />
          <span className="mt-2 block text-xs text-gray-500">{t("profile.avatarHint")}</span>
        </label>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={status === "saving" || uploading}
            className="rounded-lg bg-[#DC7000] px-6 py-3 font-semibold text-white transition hover:bg-[#F08016] disabled:cursor-wait disabled:opacity-60"
          >
            {status === "saving" ? t("profile.saving") : uploading ? t("profile.uploading") : t("profile.save")}
          </button>
          {message && <p role={status === "error" ? "alert" : "status"} className={`text-sm ${status === "error" ? "text-red-400" : "text-green-400"}`}>{message}</p>}
        </div>
      </form>
    </section>
  );
}