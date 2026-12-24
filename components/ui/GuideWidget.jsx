"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { detectGuideLanguage, guideNetworkError } from "@/lib/guide-language";

const BUTTON_WIDTH = 52;
const BUTTON_HEIGHT = 52;
const SAFE_PAD = 16;

function playGuideChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const unlock = () => { try { if (ctx.state === "suspended") ctx.resume(); } catch {} };
    if (ctx.state === "suspended") {
      const handler = () => { unlock(); window.removeEventListener("pointerdown", handler); window.removeEventListener("keydown", handler); };
      window.addEventListener("pointerdown", handler, { once: true });
      window.addEventListener("keydown", handler, { once: true });
    }
    const now = ctx.currentTime;
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.07, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.18);
    });
  } catch {}
}

async function readJsonResponse(response) {
  try {
    const data = await response.json();
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

function sanitizeActivityLabel(value, maxLength = 100) {
  if (typeof value !== "string") return "";
  const text = value.trim();
  if (!text || /password|passcode|token|cookie|secret|authorization|api[ _-]?key|local[ _-]?storage|session|csrf/i.test(text)) return "";
  return text
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted]")
    .replace(/\b(?:Bearer\s+)?[A-Za-z0-9_-]{24,}\b/g, "[redacted]")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, maxLength);
}

function sanitizeActivityPathname(value) {
  if (typeof value !== "string") return "/";
  const path = value.split(/[?#]/, 1)[0].trim();
  if (!path.startsWith("/") || path.startsWith("//")) return "/";
  const segments = path.split("/").filter(Boolean).slice(0, 8).map((segment) => {
    if (/^[A-Za-z0-9_-]{24,}$/.test(segment) || /(?:token|secret|cookie|session)[-_:=]/i.test(segment)) return "[redacted]";
    return segment.replace(/[^A-Za-z0-9._~-]/g, "").slice(0, 64);
  }).filter(Boolean);
  return `/${segments.join("/")}`.slice(0, 180);
}

export default function GuideWidget() {
  const { t, locale } = useLanguage();
  const inputPlaceholder = locale === "az"
    ? "Sual yaz\u0131n..."
    : locale === "ru"
      ? "\u0417\u0430\u0434\u0430\u0439\u0442\u0435 \u0432\u043e\u043f\u0440\u043e\u0441..."
      : "Ask a question...";
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const toastTimer = useRef(null);
  const [pageContext, setPageContext] = useState({
    pathname: sanitizeActivityPathname(pathname || ""),
    title: "",
    headings: [],
    activeSection: "",
    clickedSection: "",
    focusedFieldName: "",
  });
  const [viewportSnapshot, setViewportSnapshot] = useState("");
  const [muted, setMuted] = useState(false);
  const [analysisSuggestions, setAnalysisSuggestions] = useState([]);
  const [toast, setToast] = useState(null);
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });
  const messagesContainerRef = useRef(null);
  const analysisTimerRef = useRef(null);
  const analysisRequestRef = useRef(null);
  const analysisByRouteRef = useRef(new Map());
  const currentPathRef = useRef(sanitizeActivityPathname(pathname || "/"));
  const lastToastRef = useRef("");
  const activeSectionRef = useRef("");
  const autoScrollPausedRef = useRef(false);
  const lastMessagesScrollTopRef = useRef(0);
  const touchStartYRef = useRef(null);
  const launcherButtonRef = useRef(null);
  const openRef = useRef(open);
  const mutedRef = useRef(muted);
  openRef.current = open;
  mutedRef.current = muted;

  const collectSnapshot = useCallback(() => {
    try {
      const headings = Array.from(document.querySelectorAll("h1, h2, h3"));
      const visibleHeadings = headings.filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      });
      const visibleLabels = visibleHeadings
        .map((el) => sanitizeActivityLabel(el.textContent || ""))
        .filter(Boolean)
        .filter((label, index, list) => list.indexOf(label) === index)
        .slice(0, 8);
      const activeSection = sanitizeActivityLabel(activeSectionRef.current)
        || visibleLabels[0]
        || "";
      const snapshot = visibleLabels.join(" | ").slice(0, 500);
      setViewportSnapshot(snapshot);
      setPageContext((current) => {
        if (
          current.title === sanitizeActivityLabel(document.title || "", 140)
          && current.headings.join("|") === visibleLabels.join("|")
          && current.activeSection === activeSection
        ) return current;
        return {
          ...current,
          title: sanitizeActivityLabel(document.title || "", 140),
          headings: visibleLabels,
          activeSection,
        };
      });
    } catch {
      setViewportSnapshot("");
    }
  }, []);

  const scrollMessagesToBottom = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container || autoScrollPausedRef.current) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const current = messagesContainerRef.current;
        if (!current || autoScrollPausedRef.current) return;
        current.scrollTo({ top: current.scrollHeight, behavior: "auto" });
      });
    });
  }, []);

  useEffect(() => {
    scrollMessagesToBottom();
  }, [open, messages, loading, analysisSuggestions, scrollMessagesToBottom]);

  useEffect(() => {
    try { setMuted(localStorage.getItem("guide-muted") === "1"); } catch {}
  }, []);

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      try { localStorage.setItem("guide-muted", next ? "1" : "0"); } catch {}
      return next;
    });
  };

  useEffect(() => {
    collectSnapshot();
    let scrollTimer;
    let observerTimer;
    const headings = Array.from(document.querySelectorAll("h1, h2, h3"));
    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          const activeEntry = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (activeEntry) {
            activeSectionRef.current = sanitizeActivityLabel(activeEntry.target.textContent || "");
            clearTimeout(observerTimer);
            observerTimer = setTimeout(collectSnapshot, 250);
          }
        }, { rootMargin: "-10% 0px -60% 0px" })
      : null;
    headings.forEach((heading) => observer?.observe(heading));
    const onScroll = () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(collectSnapshot, 350);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(scrollTimer);
      clearTimeout(observerTimer);
      observer?.disconnect();
    };
  }, [pathname, collectSnapshot]);
  useEffect(() => {
    if (open) {
      setToast(null);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    }
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [open]);
  useEffect(() => {
    const route = sanitizeActivityPathname(pathname || window.location.pathname);
    activeSectionRef.current = "";
    setPageContext({
      pathname: route,
      title: sanitizeActivityLabel(document.title || "", 140),
      headings: [],
      activeSection: "",
      clickedSection: "",
      focusedFieldName: "",
    });
    collectSnapshot();

    const onSectionClick = (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.closest("input, textarea, select, [contenteditable='true']")) return;
      const clickedHeading = target.matches("h1, h2, h3")
        ? target
        : target.closest("section, article")?.querySelector("h1, h2, h3");
      const clickedSection = sanitizeActivityLabel(clickedHeading?.textContent || "");
      if (clickedSection) {
        setPageContext((current) => ({ ...current, clickedSection }));
      }
    };

    const onFieldFocus = (event) => {
      const target = event.target instanceof Element ? event.target.closest("input, textarea, select") : null;
      if (!target) return;
      const type = (target.getAttribute("type") || "").toLowerCase();
      if (type === "password" || type === "hidden") return;
      const fieldName = sanitizeActivityLabel(
        target.getAttribute("aria-label")
          || target.labels?.[0]?.textContent
          || target.getAttribute("name")
          || target.id,
        60
      );
      if (fieldName) setPageContext((current) => ({ ...current, focusedFieldName: fieldName }));
    };

    document.addEventListener("click", onSectionClick, true);
    document.addEventListener("focusin", onFieldFocus, true);
    return () => {
      document.removeEventListener("click", onSectionClick, true);
      document.removeEventListener("focusin", onFieldFocus, true);
    };
  }, [pathname, collectSnapshot]);

  useEffect(() => {
    currentPathRef.current = sanitizeActivityPathname(pathname || "/");
    analysisRequestRef.current?.abort();
    setAnalysisSuggestions([]);
  }, [pathname]);

  useEffect(() => {
    const route = sanitizeActivityPathname(pathname || "/");
    const title = sanitizeActivityLabel(pageContext.title || document.title || "", 140);
    const snapshot = viewportSnapshot;
    const fingerprint = `${locale}\u0000${JSON.stringify(pageContext)}\u0000${snapshot}`;
    let cancelled = false;

    const runAnalysis = async () => {
      if (cancelled || currentPathRef.current !== route) return;
      const now = Date.now();
      const previous = analysisByRouteRef.current.get(route);
      if (previous?.fingerprint === fingerprint) return;
      if (previous && now - previous.at < 60_000) {
        analysisTimerRef.current = setTimeout(runAnalysis, 60_000 - (now - previous.at));
        return;
      }

      analysisByRouteRef.current.set(route, { fingerprint, at: now });
      const controller = new AbortController();
      analysisRequestRef.current = controller;
      try {
        const response = await fetch("/api/guide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "analyze_page",
            pathname: route,
            locale,
            title,
            headings: pageContext.headings,
            activeSection: pageContext.activeSection,
            clickedSection: pageContext.clickedSection,
            focusedFieldName: pageContext.focusedFieldName,
            viewportSnapshot: snapshot,
          }),
          signal: controller.signal,
        });
        const data = await readJsonResponse(response);
        if (!response.ok || !data || currentPathRef.current !== route || cancelled) return;

        const suggestions = Array.isArray(data.suggestions)
          ? data.suggestions.filter((item) => typeof item === "string" && item.trim()).slice(0, 3)
          : [];
        if (suggestions.length > 0) setAnalysisSuggestions(suggestions);

        const toastMessage = typeof data.toastMessage === "string" ? data.toastMessage.trim() : "";
        if (!openRef.current && toastMessage && toastMessage !== lastToastRef.current) {
          lastToastRef.current = toastMessage;
          setToast(toastMessage);
          if (!mutedRef.current) playGuideChime();
          if (toastTimer.current) clearTimeout(toastTimer.current);
          toastTimer.current = setTimeout(() => setToast(null), 9000);
        }
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.warn("Guide page analysis could not be loaded.");
        }
      }
    };

    clearTimeout(analysisTimerRef.current);
    analysisTimerRef.current = setTimeout(runAnalysis, 500);
    return () => {
      cancelled = true;
      clearTimeout(analysisTimerRef.current);
    };
  }, [pathname, locale, pageContext, viewportSnapshot]);

  useEffect(() => {
    const syncViewport = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    syncViewport();
    window.addEventListener("resize", syncViewport, { passive: true });
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  const onButtonClick = () => {
    setOpen((prev) => !prev);
  };

  const openProactiveMessage = () => {
    if (toast) {
      setMessages((previous) => {
        if (previous.some((message) => message.role === "assistant" && message.text === toast)) return previous;
        const proactive = { id: `guide-context-${Date.now()}`, role: "assistant", text: toast, recs: [] };
        return previous.some((message) => message.role === "assistant")
          ? [...previous, proactive]
          : [proactive, ...previous];
      });
    }
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
    setOpen(true);
  };

  const send = async (presetText) => {
    if (loading) return;
    const msg = (typeof presetText === "string" ? presetText : input).trim();
    if (!msg) return;
    const messageLanguage = detectGuideLanguage(msg, locale);

    if (typeof presetText !== "string") setInput("");

    const historySnapshot = messages
      .filter((m) => m.role === "user" || (m.role === "assistant" && !m.errorStatus))
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    autoScrollPausedRef.current = false;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: msg }]);
    setLoading(true);

    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          locale: messageLanguage,
          pageContext,
          viewportSnapshot,
          history: historySnapshot,
        }),
      });
      const data = await readJsonResponse(res) || {};
      const replyText = [data.reply, data.answer]
        .find((value) => typeof value === "string" && value.trim())
        || `${guideNetworkError(messageLanguage)} (HTTP ${res.status})`;
      const recs = Array.isArray(data.recommendations) ? data.recommendations.slice(0, 3) : [];
      if (Array.isArray(data.suggestions)) {
        setAnalysisSuggestions(data.suggestions.filter((item) => typeof item === "string" && item.trim()).slice(0, 3));
      }
      const errorStatus = !res.ok ? res.status : null;

      autoScrollPausedRef.current = false;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: replyText,
          recs,
          errorStatus,
          reason: typeof data.reason === "string" ? data.reason : "",
        },
      ]);
    } catch {
      autoScrollPausedRef.current = false;
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: guideNetworkError(messageLanguage),
          errorStatus: 0,
          reason: "",
          recs: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const computeDrawerStyle = () => {
    const vw = Math.max(SAFE_PAD * 2 + 1, viewport.w);
    const vh = Math.max(1, viewport.h);
    const drawerW = Math.min(368, vw - SAFE_PAD * 2);
    const maxCapH = Math.min(520, Math.floor(vh * 0.8) - SAFE_PAD);

    const buttonRect = launcherButtonRef.current?.getBoundingClientRect();
    const btnX = buttonRect?.left ?? (vw - 24 - BUTTON_WIDTH);
    const btnY = buttonRect?.top ?? (vh - 24 - BUTTON_HEIGHT);

    const left = Math.round(
      Math.max(SAFE_PAD, Math.min(vw - drawerW - SAFE_PAD, btnX + BUTTON_WIDTH - drawerW))
    );

    const spaceAbove = btnY - SAFE_PAD - 12;
    const spaceBelow = vh - (btnY + BUTTON_HEIGHT) - SAFE_PAD - 12;

    if (spaceAbove >= 300 || (spaceAbove >= spaceBelow && spaceAbove >= 240)) {
      const clampedMaxH = Math.max(240, Math.min(maxCapH, spaceAbove));
      return {
        left: `${left}px`,
        width: `${drawerW}px`,
        bottom: `${Math.max(SAFE_PAD, vh - btnY + 12)}px`,
        maxHeight: `min(80dvh, ${clampedMaxH}px)`,
      };
    }

    if (spaceBelow >= 280) {
      const clampedMaxH = Math.max(240, Math.min(maxCapH, spaceBelow));
      return {
        left: `${left}px`,
        width: `${drawerW}px`,
        top: `${Math.max(SAFE_PAD, btnY + BUTTON_HEIGHT + 12)}px`,
        maxHeight: `min(80dvh, ${clampedMaxH}px)`,
      };
    }

    return {
      left: `${left}px`,
      width: `${drawerW}px`,
      bottom: "max(16px, env(safe-area-inset-bottom))",
      maxHeight: "min(80dvh, calc(100dvh - 32px))",
    };
  };

  const visibleChips = analysisSuggestions;


  return (
    <>
      <div className="fixed right-6 bottom-6 z-40" style={{ pointerEvents: "none", overflowAnchor: "none" }}>
        {toast && !open && (
          <div
            role="group"
            aria-label="Guide message"
            onClick={openProactiveMessage}
            className="absolute bottom-0 right-full mr-3 flex w-max min-w-[220px] max-w-[min(320px,calc(100vw_-_6.25rem))] items-center gap-2 whitespace-normal break-words leading-snug text-sm sm:max-w-[min(360px,calc(100vw_-_6.25rem))]"
            style={{
              padding: "0.5rem 0.625rem",
              background: "#18181b",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: "16px 16px 4px 16px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.38)",
              color: "#e5e7eb",
              backdropFilter: "none",
              pointerEvents: "auto",
              overflowAnchor: "none",
            }}
          >
            <button
              type="button"
              className="min-w-0 flex-1 line-clamp-3 text-left whitespace-normal break-words leading-snug text-gray-100 hover:text-white"
              aria-label="Open Guide conversation"
            >
              {toast}
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                if (toastTimer.current) clearTimeout(toastTimer.current);
                setToast(null);
              }}
              aria-label="Dismiss message"
              className="shrink-0 rounded px-1 text-lg leading-none text-gray-400 hover:text-white"
            >
              &times;
            </button>
          </div>
        )}
        <button
          ref={launcherButtonRef}
          type="button"
          onClick={onButtonClick}
          style={{ flexShrink: 0, pointerEvents: "auto" }}
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full border border-[#F29A3F]/60 bg-[#DC7000] text-white shadow-xl transition-colors hover:bg-[#F08016] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label={t("guide.title")}
          aria-expanded={open}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none"
          >
            <path
              d="M12 3L14.2 8.8L20 11L14.2 13.2L12 19L9.8 13.2L4 11L9.8 8.8L12 3Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <circle cx="19" cy="5" r="1.5" fill="currentColor" />
            <circle cx="5.5" cy="18.5" r="1.25" fill="currentColor" />
          </svg>
        </button>
      </div>
      {open && (
          <section
          aria-label={t("guide.title")}
          className="fixed z-[2147483639] flex flex-col min-h-0 min-w-0 overflow-hidden rounded-2xl border border-white/15 bg-[#141414] shadow-2xl"
          style={{ ...computeDrawerStyle(), backgroundColor: "#141414", contain: "layout", overflowAnchor: "none", pointerEvents: "auto" }}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0c0c0c] px-4 py-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">{t("guide.title")}</h2>
              <p className="truncate text-[11px] text-gray-400">{t("guide.subtitle")}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("guide.close")}
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-1.5 border-b border-white/10 px-4 py-2">
            {visibleChips.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={loading}
                onClick={() => send(chip)}
                className="rounded-full border border-[#DC7000]/45 bg-[#DC7000]/10 px-2.5 py-1 text-xs text-[#F29A3F] transition-colors hover:bg-[#DC7000] hover:text-white disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          <div
            ref={messagesContainerRef}
            onWheel={(event) => {
              if (loading && event.deltaY < 0) autoScrollPausedRef.current = true;
            }}
            onTouchStart={(event) => { touchStartYRef.current = event.touches[0]?.clientY ?? null; }}
            onTouchMove={(event) => {
              const currentY = event.touches[0]?.clientY;
              if (loading && touchStartYRef.current !== null && currentY > touchStartYRef.current) {
                autoScrollPausedRef.current = true;
              }
              touchStartYRef.current = currentY ?? null;
            }}
            onScroll={(event) => {
              const element = event.currentTarget;
              if (loading && element.scrollTop < lastMessagesScrollTopRef.current - 1) {
                autoScrollPausedRef.current = true;
              }
              lastMessagesScrollTopRef.current = element.scrollTop;
              if (element.scrollHeight - element.scrollTop - element.clientHeight <= 80) {
                autoScrollPausedRef.current = false;
              }
            }}
            className="guide-widget-scroll flex-1 min-h-0 min-w-0 space-y-3 overflow-y-auto pl-4 pr-3 py-3.5 motion-reduce:scroll-auto"
            style={{
              overscrollBehavior: "contain",
              scrollbarWidth: "thin",
              scrollbarColor: "#3f3f46 transparent",
            }}
          >
            {messages.length === 0 && (
              <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs leading-5 text-gray-300">
                {t("guide.welcome")}
              </p>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col gap-2 ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] break-words rounded-xl px-3.5 py-2.5 text-sm leading-5 ${
                    m.role === "user"
                      ? "bg-[#DC7000] text-white"
                      : "border border-white/10 bg-white/[0.06] text-gray-200"
                  }`}
                >
                  {m.text}
                </div>

                {(m.errorStatus !== null && m.errorStatus !== undefined) && (
                  <div className="flex max-w-[95%] flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-200">
                      HTTP {m.errorStatus || "ERR"}
                    </span>
                    {m.reason && (
                      <span className="break-words text-gray-400">{m.reason}</span>
                    )}
                  </div>
                )}

                {Array.isArray(m.recs) && m.recs.length > 0 && (
                  <div className="w-full space-y-1.5 pt-0.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400">
                      {t("guide.recommended")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {m.recs.slice(0, 3).map((rec) => (
                        <Link
                          key={rec.slug}
                          href={`/games/${encodeURIComponent(rec.slug)}`}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-[#DC7000]/50 bg-[#DC7000]/10 px-2.5 py-1 text-xs font-medium text-[#F29A3F] transition-colors hover:bg-[#DC7000] hover:text-white"
                        >
                          {rec.title || rec.slug}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <p className="text-xs text-gray-400">{t("guide.sending")}</p>
            )}
          </div>

          <style jsx>{`
            .guide-widget-scroll::-webkit-scrollbar {
              width: 6px;
            }
            .guide-widget-scroll::-webkit-scrollbar-track {
              background: transparent;
              border-radius: 9999px;
            }
            .guide-widget-scroll::-webkit-scrollbar-thumb {
              background: #3f3f46;
              border-radius: 9999px;
            }
            .guide-widget-scroll::-webkit-scrollbar-thumb:hover {
              background: #52525b;
            }
          `}</style>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex shrink-0 items-center gap-2 border-t border-white/10 bg-[#0c0c0c] px-3 py-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={inputPlaceholder}
              disabled={loading}
              maxLength={1000}
              className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap rounded-lg bg-gray-100 py-2 pl-3 pr-2 text-sm text-black outline-none placeholder-gray-500 disabled:opacity-70"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="shrink-0 rounded-lg border border-[#F29A3F]/60 bg-[#DC7000] px-3.5 py-2 text-sm font-semibold text-white transition-colors enabled:hover:bg-[#F08016] enabled:active:bg-[#c46400] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-[#3f2b1c] disabled:text-gray-400 disabled:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {t("guide.send")}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
