"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const STORAGE_KEY = "guide-widget-pos";
const STORAGE_VERSION = 2;
const DRAG_THRESHOLD_PX = 6;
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

function isValidFinitePos(val) {
  return Boolean(val) && Number.isFinite(val.x) && Number.isFinite(val.y);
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
  const [pos, setPos] = useState({ x: null, y: null });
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
  const [guideStatus, setGuideStatus] = useState({ checked: false, configured: true, envVar: "GEMINI_API_KEY" });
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
  const launcherRowRef = useRef(null);
  const launcherButtonRef = useRef(null);
  const elementSizeRef = useRef({ width: BUTTON_WIDTH, height: BUTTON_HEIGHT });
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
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const current = messagesContainerRef.current;
        if (!current || autoScrollPausedRef.current) return;
        current.scrollTo({
          top: current.scrollHeight,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      });
    });
  }, []);

  useEffect(() => {
    scrollMessagesToBottom();
  }, [messages, loading, scrollMessagesToBottom]);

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

  const dragging = useRef(false);
  const moved = useRef(false);
  const suppressNextClick = useRef(false);
  const pointerStart = useRef({ x: 0, y: 0 });
  const elementStart = useRef({ x: 0, y: 0 });

  const clampPosition = useCallback((x, y, vw = window.innerWidth, vh = window.innerHeight, width = BUTTON_WIDTH, height = BUTTON_HEIGHT) => {
    const maxX = Math.max(SAFE_PAD, vw - width - SAFE_PAD);
    const maxY = Math.max(SAFE_PAD, vh - height - SAFE_PAD);
    return {
      x: Math.round(Math.max(SAFE_PAD, Math.min(maxX, x))),
      y: Math.round(Math.max(SAFE_PAD, Math.min(maxY, y))),
    };
  }, []);

  useEffect(() => {
    const syncViewport = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    syncViewport();

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const maxValidX = vw - BUTTON_WIDTH - SAFE_PAD;
        const maxValidY = vh - BUTTON_HEIGHT - SAFE_PAD;
        const isOutOfBounds =
          !isValidFinitePos(saved) ||
          saved.v !== STORAGE_VERSION ||
          saved.x < SAFE_PAD ||
          saved.y < SAFE_PAD ||
          saved.x > maxValidX ||
          saved.y > maxValidY;

        if (isOutOfBounds) {
          window.localStorage.removeItem(STORAGE_KEY);
          setPos({ x: null, y: null });
        } else {
          setPos(clampPosition(saved.x, saved.y, vw, vh));
        }
      }
    } catch {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {}
    }

    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport({ w: vw, h: vh });
      setPos((prev) => (prev.x === null
        ? prev
        : clampPosition(prev.x, prev.y, vw, vh, elementSizeRef.current.width, elementSizeRef.current.height)));
    };
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, [clampPosition]);

  useEffect(() => {
    if (!open || guideStatus.checked) return;
    fetch("/api/guide", { cache: "no-store" })
      .then((res) => (res.ok ? readJsonResponse(res) : null))
      .then((data) => {
        if (data && typeof data.configured === "boolean") {
          setGuideStatus({
            checked: true,
            configured: data.configured,
            envVar: data.envVar || "GEMINI_API_KEY",
          });
        }
      })
      .catch(() => {});
  }, [open, guideStatus.checked]);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const rect = launcherRowRef.current?.getBoundingClientRect() || e.currentTarget.getBoundingClientRect();
    dragging.current = true;
    moved.current = false;
    suppressNextClick.current = false;
    pointerStart.current = { x: e.clientX, y: e.clientY };
    elementStart.current = { x: rect.left, y: rect.top };
    elementSizeRef.current = { width: rect.width, height: rect.height };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!dragging.current) return;
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;
    if (!moved.current && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    moved.current = true;
    setPos(clampPosition(
      elementStart.current.x + dx,
      elementStart.current.y + dy,
      window.innerWidth,
      window.innerHeight,
      elementSizeRef.current.width,
      elementSizeRef.current.height
    ));
  };

  const onPointerEnd = (e) => {
    if (!dragging.current) return;
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (moved.current) {
      suppressNextClick.current = true;
      setPos((current) => {
        const clamped = current.x === null ? current : clampPosition(
          current.x,
          current.y,
          window.innerWidth,
          window.innerHeight,
          elementSizeRef.current.width,
          elementSizeRef.current.height
        );
        if (clamped.x !== null) {
          try {
            window.localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify({ ...clamped, v: STORAGE_VERSION })
            );
          } catch {}
        }
        return clamped;
      });
    }
  };

  const onButtonClick = () => {
    if (suppressNextClick.current) {
      suppressNextClick.current = false;
      return;
    }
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

  const launcherAtDefaultPosition = pos?.x == null || pos?.y == null;
  const launcherRowStyle = {
    position: "fixed",
    right: launcherAtDefaultPosition ? "1.5rem" : "auto",
    bottom: launcherAtDefaultPosition ? "max(1.5rem, env(safe-area-inset-bottom))" : "auto",
    left: launcherAtDefaultPosition ? undefined : `${pos.x}px`,
    top: launcherAtDefaultPosition ? undefined : `${pos.y}px`,
    zIndex: 2147483640,
    isolation: "isolate",
    display: "flex",
    alignItems: "flex-end",
    gap: "0.625rem",
    flexDirection: "row",
  };

  const resetPosition = () => {
    setPos({ x: null, y: null });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const send = async (presetText) => {
    if (loading) return;
    const msg = (typeof presetText === "string" ? presetText : input).trim();
    if (!msg) return;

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
          locale,
          pageContext,
          viewportSnapshot,
          history: historySnapshot,
        }),
      });
      const data = await readJsonResponse(res) || {};
      const replyText = [data.reply, data.answer, data.error]
        .find((value) => typeof value === "string" && value.trim())
        || `${t("guide.networkError")} (HTTP ${res.status})`;
      const recs = Array.isArray(data.recommendations) ? data.recommendations.slice(0, 3) : [];
      if (Array.isArray(data.suggestions)) {
        setAnalysisSuggestions(data.suggestions.filter((item) => typeof item === "string" && item.trim()).slice(0, 3));
      }
      const isUnconfigured = data.configured === false;
      const errorStatus = !res.ok ? res.status : null;

      if (isUnconfigured) {
        setGuideStatus({
          checked: true,
          configured: false,
          envVar: data.envVar || "GEMINI_API_KEY",
        });
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: replyText,
          recs,
          unconfigured: isUnconfigured,
          errorStatus,
          reason: typeof data.reason === "string" ? data.reason : "",
          envVar: data.envVar || "GEMINI_API_KEY",
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: t("guide.networkError"),
          errorStatus: 0,
          reason: err?.message || "Network request failed",
          recs: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const computeDrawerStyle = () => {
    const vw = Math.max(320, viewport.w);
    const vh = Math.max(360, viewport.h);
    const drawerW = Math.min(368, vw - SAFE_PAD * 2);
    const maxCapH = Math.min(520, Math.floor(vh * 0.8) - SAFE_PAD);

    const buttonRect = launcherButtonRef.current?.getBoundingClientRect();
    const btnX = buttonRect?.left ?? (pos.x !== null ? pos.x : vw - 24 - BUTTON_WIDTH);
    const btnY = buttonRect?.top ?? (pos.y !== null ? pos.y : vh - 24 - BUTTON_HEIGHT);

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
      <div ref={launcherRowRef} style={launcherRowStyle}>
        {toast && !open && (
          <div
            role="group"
            aria-label="Guide message"
            onClick={openProactiveMessage}
            className="flex items-center gap-2 text-sm"
            style={{
              maxWidth: "min(20rem, calc(100vw - 5.5rem))",
              padding: "0.5rem 0.625rem",
              background: "#18181b",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: "16px 16px 4px 16px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.38)",
              color: "#e5e7eb",
              backdropFilter: "none",
            }}
          >
            <button
              type="button"
              className="min-w-0 flex-1 text-left leading-5 text-gray-100 hover:text-white"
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
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClick={onButtonClick}
          style={{ flexShrink: 0 }}
          className="flex h-[52px] w-[52px] cursor-grab items-center justify-center rounded-full border border-[#F29A3F]/60 bg-[#DC7000] text-white shadow-xl transition-colors hover:bg-[#F08016] active:cursor-grabbing touch-none select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
          style={computeDrawerStyle()}
          className="fixed z-[2147483639] flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#141414] shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-black/40 px-4 py-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">{t("guide.title")}</h2>
              <p className="truncate text-[11px] text-gray-400">{t("guide.subtitle")}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {pos.x !== null && (
                <button
                  type="button"
                  onClick={resetPosition}
                  title={t("guide.resetPosition")}
                  aria-label={t("guide.resetPosition")}
                  className="rounded-lg p-1.5 text-xs text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  ↺
                </button>
              )}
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

          {guideStatus.checked && !guideStatus.configured && (
            <div className="shrink-0 border-b border-amber-500/25 bg-amber-500/10 px-4 py-2 text-[11px] text-amber-200">
              {t("guide.unconfiguredBadge")}
            </div>
          )}

          <div className="flex shrink-0 flex-wrap gap-2 border-b border-white/10 px-4 py-2.5">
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
            className="guide-messages min-h-[140px] min-w-0 flex-1 space-y-3 overflow-y-auto scroll-smooth px-4 py-3.5 motion-reduce:scroll-auto"
            style={{
              overscrollBehavior: "contain",
              scrollbarWidth: "thin",
              scrollbarColor: "#3f3f46 #18181b",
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

                {m.unconfigured && (
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded border border-amber-400/30 bg-black/50 px-2 py-0.5 text-[11px] text-amber-300">
                      {m.envVar || "GEMINI_API_KEY"}
                    </code>
                    <Link
                      href="/contact"
                      onClick={() => setOpen(false)}
                      className="rounded-lg border border-[#DC7000]/50 px-2.5 py-1 text-xs font-medium text-[#F29A3F] hover:bg-[#DC7000] hover:text-white"
                    >
                      {t("guide.openContact")}
                    </Link>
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
            .guide-messages::-webkit-scrollbar {
              width: 6px;
            }
            .guide-messages::-webkit-scrollbar-track {
              background: #18181b;
              border-radius: 9999px;
            }
            .guide-messages::-webkit-scrollbar-thumb {
              background: #3f3f46;
              border: 1px solid #18181b;
              border-radius: 9999px;
            }
            .guide-messages::-webkit-scrollbar-thumb:hover {
              background: #52525b;
            }
          `}</style>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex shrink-0 items-center gap-2 border-t border-white/10 bg-black/40 px-3 py-3"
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
