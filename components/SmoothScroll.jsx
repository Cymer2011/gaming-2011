"use client";

import { useEffect } from "react";

function hasCachedScrollableAncestor(target, cache) {
  let element = target instanceof Element ? target : target?.parentElement;

  while (element && element !== document.body && element !== document.documentElement) {
    if (cache.get(element)) return true;
    element = element.parentElement;
  }

  return false;
}

export default function SmoothScroll() {
  useEffect(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nestedScrollCache = new WeakMap();
    let animationFrame = 0;
    let metricsFrame = 0;
    let targetY = null;
    let previousFrameTime = 0;
    let maxScroll = 0;
    let viewportHeight = window.innerHeight;
    let currentScrollY = window.scrollY;
    let touching = false;
    let draggingScrollbar = false;

    const stop = () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      targetY = null;
      root.classList.remove("smooth-wheel-active");
    };

    const refreshMetrics = () => {
      metricsFrame = 0;
      const scrollElement = document.scrollingElement || document.documentElement;
      maxScroll = Math.max(0, scrollElement.scrollHeight - scrollElement.clientHeight);
      viewportHeight = scrollElement.clientHeight || window.innerHeight;

      for (const element of document.body.querySelectorAll("*")) {
        const style = window.getComputedStyle(element);
        const hasScrollOverflow = /(auto|scroll|overlay)/.test(style.overflowY);
        nestedScrollCache.set(
          element,
          hasScrollOverflow && element.scrollHeight > element.clientHeight + 1
        );
      }
    };

    const scheduleMetrics = () => {
      if (!metricsFrame) metricsFrame = window.requestAnimationFrame(refreshMetrics);
    };

    const animate = (time) => {
      animationFrame = 0;
      if (targetY === null) return;

      const difference = targetY - currentScrollY;
      const elapsed = Math.min(32, Math.max(8, time - (previousFrameTime || time - 16)));
      previousFrameTime = time;
      const amount = 1 - Math.exp(-elapsed / 100);

      if (Math.abs(difference) < 0.7) {
        window.scrollTo({ top: targetY, left: window.scrollX, behavior: "auto" });
        currentScrollY = targetY;
        stop();
        return;
      }

      currentScrollY += difference * amount;
      window.scrollTo({ top: currentScrollY, left: window.scrollX, behavior: "auto" });
      animationFrame = window.requestAnimationFrame(animate);
    };

    const onWheel = (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (
        reducedMotion.matches ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.shiftKey ||
        draggingScrollbar ||
        touching ||
        root.classList.contains("custom-scrollbar-dragging") ||
        Math.abs(event.deltaY) < Math.abs(event.deltaX) ||
        target?.closest("input, textarea, select, [contenteditable], [role='textbox']") ||
        hasCachedScrollableAncestor(event.target, nestedScrollCache)
      ) {
        stop();
        return;
      }

      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewportHeight : 1;
      const delta = event.deltaY * unit;
      if (!delta) return;

      const currentTarget = targetY === null ? currentScrollY : targetY;
      const nextTarget = Math.max(0, Math.min(maxScroll, currentTarget + delta));
      if (Math.abs(nextTarget - currentTarget) < 0.5) return;

      event.preventDefault();
      targetY = nextTarget;
      root.classList.add("smooth-wheel-active");
      if (!animationFrame) {
        previousFrameTime = performance.now();
        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    const onScroll = () => {
      currentScrollY = window.scrollY;
    };

    const onPointerDown = (event) => {
      stop();
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(".custom-scrollbar__thumb")) {
        draggingScrollbar = true;
        root.classList.add("smooth-wheel-active");
      }
      if (event.pointerType === "touch") touching = true;
    };

    const onPointerEnd = (event) => {
      if (event.pointerType === "touch") touching = false;
      draggingScrollbar = root.classList.contains("custom-scrollbar-dragging");
      if (!draggingScrollbar) root.classList.remove("smooth-wheel-active");
    };

    const onTouchStart = () => {
      touching = true;
      stop();
    };
    const onTouchEnd = () => {
      touching = false;
    };
    const onMotionChange = () => {
      if (reducedMotion.matches) stop();
    };

    refreshMetrics();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleMetrics, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerEnd, { passive: true });
    window.addEventListener("pointercancel", onPointerEnd, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", stop);
    window.addEventListener("popstate", stop);

    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(scheduleMetrics);
    resizeObserver?.observe(document.documentElement);
    if (document.body) resizeObserver?.observe(document.body);

    const mutationObserver = new MutationObserver((mutations) => {
      const affectsPage = mutations.some((mutation) => {
        const target = mutation.target instanceof Element
          ? mutation.target
          : mutation.target.parentElement;
        return !target?.closest(".custom-scrollbar");
      });
      if (affectsPage) scheduleMetrics();
    });
    if (document.body) {
      mutationObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["class", "style"],
        childList: true,
        subtree: true,
      });
    }

    reducedMotion.addEventListener?.("change", onMotionChange);

    return () => {
      stop();
      if (metricsFrame) window.cancelAnimationFrame(metricsFrame);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scheduleMetrics);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", stop);
      window.removeEventListener("popstate", stop);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      reducedMotion.removeEventListener?.("change", onMotionChange);
    };
  }, []);

  return null;
}
