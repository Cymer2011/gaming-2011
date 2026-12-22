"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { dictionaries, languages, translate } from "./messages";

const LanguageContext = createContext(null);
const STORAGE_KEY = "gaming-language";

export function LanguageProvider({ children }) {
  const [locale, setLocaleState] = useState("en");

  useEffect(() => {
    let active = true;
    const restoreLanguage = async () => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (active && saved && dictionaries[saved]) setLocaleState(saved);
      } catch {
        // Storage can be unavailable; English remains usable.
      }
      try {
        const response = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        const preferredLanguage = data.user?.preferredLanguage;
        if (!active || !dictionaries[preferredLanguage]) return;
        setLocaleState(preferredLanguage);
        try {
          window.localStorage.setItem(STORAGE_KEY, preferredLanguage);
        } catch {
          // The authenticated preference still applies for this page view.
        }
      } catch {
        // Language choice remains available when the auth endpoint is offline.
      }
    };
    const handleAuthChanged = () => { void restoreLanguage(); };
    void restoreLanguage();
    window.addEventListener("auth:changed", handleAuthChanged);
    return () => {
      active = false;
      window.removeEventListener("auth:changed", handleAuthChanged);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((nextLocale) => {
    if (!dictionaries[nextLocale]) return;
    setLocaleState(nextLocale);
    document.documentElement.lang = nextLocale;
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLocale);
    } catch {
      // The current session still switches even if persistence is blocked.
    }
  }, []);

  const t = useCallback((key, values) => translate(locale, key, values), [locale]);
  const value = useMemo(() => ({ locale, languages, setLocale, t }), [locale, setLocale, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider.");
  return context;
}
