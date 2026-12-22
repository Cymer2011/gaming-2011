"use client";

import { useLanguage } from "./LanguageProvider";
import Translate from "./Translate";

export default function LocalizedDate({ value, fallbackId }) {
  const { locale } = useLanguage();
  if (!value || Number.isNaN(new Date(value).getTime())) {
    return fallbackId ? <Translate id={fallbackId} /> : null;
  }
  return new Intl.DateTimeFormat(locale === "az" ? "az-AZ" : locale === "ru" ? "ru-RU" : "en", { dateStyle: "medium" }).format(new Date(value));
}
