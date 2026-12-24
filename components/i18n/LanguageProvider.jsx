"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { dictionaries, languages, translate } from "./messages";

const LanguageContext = createContext(null);
const STORAGE_KEY = "gaming-language";
const COOKIE_KEY = "NEXT_LOCALE";

function persistLocale(nextLocale) {
  try {
    window.localStorage.setItem(STORAGE_KEY, nextLocale);
  } catch {
    // The cookie still persists the selection when local storage is unavailable.
  }
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE_KEY}=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  } catch {
    // The current page still uses the selected locale.
  }
}

export function LanguageProvider({ children, initialLocale = "en", hasLocaleCookie = false }) {
  const serverLocale = dictionaries[initialLocale] ? initialLocale : "en";
  const [locale, setLocaleState] = useState(serverLocale);

  useEffect(() => {
    let active = true;
    const restoreLanguage = async () => {
      if (hasLocaleCookie) {
        persistLocale(serverLocale);
        return;
      }

      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (active && saved && dictionaries[saved]) {
          setLocaleState(saved);
          document.documentElement.lang = saved;
          persistLocale(saved);
        }
      } catch {
        persistLocale(serverLocale);
      }

      try {
        const response = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        const preferredLanguage = data.user?.preferredLanguage;
        if (!active || !dictionaries[preferredLanguage]) return;
        setLocaleState(preferredLanguage);
        document.documentElement.lang = preferredLanguage;
        persistLocale(preferredLanguage);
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
  }, [hasLocaleCookie, serverLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((nextLocale) => {
    if (!dictionaries[nextLocale]) return;
    setLocaleState(nextLocale);
    document.documentElement.lang = nextLocale;
    persistLocale(nextLocale);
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
