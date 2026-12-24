"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

export default function ImageDropzone({ value, onChange, onError }) {
  const { t } = useLanguage();
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const uploadFile = async (file) => {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      onError?.(t("admin.cms.uploadFailed"));
      return;
    }
    if (file.size > MAX_BYTES) {
      onError?.(t("admin.cms.uploadFailed"));
      return;
    }

    setUploading(true);
    onError?.("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onError?.(data.error || t("admin.cms.uploadFailed"));
        return;
      }
      onChange(data.url || "");
    } catch {
      onError?.(t("admin.cms.uploadFailed"));
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) void uploadFile(file);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) void uploadFile(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
          dragActive
            ? "border-[#F29A3F] bg-[#DC7000]/15"
            : "border-[#DC7000]/40 bg-black/35 hover:border-[#DC7000]"
        }`}
      >
        <span className="text-sm font-medium text-gray-200">
          {uploading ? t("admin.cms.uploading") : t("admin.cms.dropzoneText")}
        </span>
        <span className="mt-1 text-xs text-gray-400">{t("admin.cms.dropzoneHint")}</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleInputChange}
          disabled={uploading}
          className="hidden"
        />
      </label>

      {uploading && (
        <div className="h-1.5 w-full overflow-hidden rounded bg-gray-800">
          <div className="h-full w-2/3 animate-pulse bg-[#DC7000]" />
        </div>
      )}

      {value && (
        <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/30 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="preview" className="h-14 w-20 rounded object-cover" />
          <span className="min-w-0 flex-1 truncate text-xs text-gray-400">{value}</span>
          <button
            type="button"
            onClick={() => onChange("")}
            className="shrink-0 rounded-lg border border-white/20 px-3 py-1 text-xs text-gray-200 hover:border-[#DC7000]"
          >
            {t("admin.cms.clearImage")}
          </button>
        </div>
      )}
    </div>
  );
}
