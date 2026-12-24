"use client";

import { useCallback, useEffect, useRef } from "react";

const MIN_THUMB_HEIGHT = 72;
const TRACK_EDGE_INSET = 10;

function getPageScroller() {
  return document.scrollingElement || document.documentElement;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default function PageScrollbar() {
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const frameRef = useRef(0);
  const dragFrameRef = useRef(0);
  const slideFrameRef = useRef(0);
  const dragRef = useRef(null);
  const isDraggingRef = useRef(false);
  const currentThumbYRef = useRef(0);
  const targetThumbYRef = useRef(0);
  const animateThumbRef = useRef(null);
  const pointerCaptureRef = useRef(false);
  const fallbackListenersRef = useRef(null);
  const pendingScrollTopRef = useRef(null);
  const userSelectRef = useRef(null);
  const metricsRef = useRef({
    maxScroll: 0,
    usableTrack: 0,
    scrollTop: 0,
    thumbHeight: 0,
    scrollable: false,
  });

  const snapThumbTo = useCallback((thumbY) => {
    if (slideFrameRef.current) {
      window.cancelAnimationFrame(slideFrameRef.current);
      slideFrameRef.current = 0;
    }
    currentThumbYRef.current = thumbY;
    targetThumbYRef.current = thumbY;
    const thumb = thumbRef.current;
    if (thumb) thumb.style.transform = `translate3d(0, ${thumbY}px, 0)`;
  }, []);

  animateThumbRef.current = () => {
    slideFrameRef.current = 0;
    const thumb = thumbRef.current;
    if (!thumb) return;

    const targetThumbY = targetThumbYRef.current;
    if (isDraggingRef.current) {
      snapThumbTo(targetThumbY);
      return;
    }

    const delta = targetThumbY - currentThumbYRef.current;
    if (Math.abs(delta) < 0.15) {
      snapThumbTo(targetThumbY);
      return;
    }

    currentThumbYRef.current += delta * 0.26;
    thumb.style.transform = `translate3d(0, ${currentThumbYRef.current}px, 0)`;
    slideFrameRef.current = window.requestAnimationFrame(() => animateThumbRef.current?.());
  };

  const update = useCallback(() => {
    frameRef.current = 0;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;

    const root = getPageScroller();
    const viewportHeight = window.innerHeight;
    const pageHeight = document.documentElement.scrollHeight;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const trackRect = track.getBoundingClientRect();
    const trackHeight = trackRect.height;
    const scrollable = maxScroll > 0 && trackHeight > 1;

    if (!scrollable) {
      metricsRef.current = {
        maxScroll,
        usableTrack: 0,
        scrollTop: 0,
        thumbHeight: 0,
        scrollable: false,
      };
      snapThumbTo(0);
      track.style.visibility = "hidden";
      track.style.pointerEvents = "none";
      thumb.style.height = "0px";
      thumb.style.transform = "translate3d(0, 0, 0)";
      thumb.tabIndex = -1;
      return;
    }

    const thumbHeight = Math.min(
      trackHeight,
      Math.max(Math.min(MIN_THUMB_HEIGHT, trackHeight), trackHeight * (viewportHeight / pageHeight))
    );
    const usableTrack = Math.max(0, trackHeight - thumbHeight);
    const scrollTop = clamp(root.scrollTop, 0, maxScroll);
    const thumbTop = clamp(
      window.scrollY <= 1 || scrollTop <= 0
        ? 0
        : scrollTop >= maxScroll
          ? usableTrack
          : (scrollTop / maxScroll) * usableTrack,
      0,
      usableTrack
    );

    metricsRef.current = { maxScroll, usableTrack, scrollTop, thumbHeight, scrollable: true };
    track.style.visibility = "visible";
    track.style.pointerEvents = "none";
    thumb.style.height = `${thumbHeight}px`;
    const currentThumbY = clamp(currentThumbYRef.current, 0, usableTrack);
    if (currentThumbY !== currentThumbYRef.current) {
      currentThumbYRef.current = currentThumbY;
      thumb.style.transform = `translate3d(0, ${currentThumbY}px, 0)`;
    }
    if (window.scrollY <= 1 || isDraggingRef.current) {
      snapThumbTo(thumbTop);
    } else {
      targetThumbYRef.current = thumbTop;
      if (!slideFrameRef.current) {
        slideFrameRef.current = window.requestAnimationFrame(() => animateThumbRef.current?.());
      }
    }
    thumb.tabIndex = 0;
    thumb.setAttribute("aria-valuemax", String(Math.round(maxScroll)));
    thumb.setAttribute("aria-valuenow", String(Math.round(scrollTop)));
  }, [snapThumbTo]);

  const scheduleUpdate = useCallback(() => {
    if (!frameRef.current) frameRef.current = window.requestAnimationFrame(update);
  }, [update]);

  useEffect(() => {
    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    const resizeObserver = typeof ResizeObserver === "function"
      ? new ResizeObserver(scheduleUpdate)
      : null;
    resizeObserver?.observe(document.documentElement);
    if (document.body) resizeObserver?.observe(document.body);

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver?.disconnect();
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
      if (dragFrameRef.current) window.cancelAnimationFrame(dragFrameRef.current);
      if (slideFrameRef.current) window.cancelAnimationFrame(slideFrameRef.current);
      const fallbackListeners = fallbackListenersRef.current;
      if (fallbackListeners) {
        window.removeEventListener("pointermove", fallbackListeners.move);
        window.removeEventListener("pointerup", fallbackListeners.end);
        window.removeEventListener("pointercancel", fallbackListeners.end);
        fallbackListenersRef.current = null;
      }
      document.documentElement.classList.remove("custom-scrollbar-dragging", "smooth-wheel-active");
      if (userSelectRef.current) {
        document.documentElement.style.userSelect = userSelectRef.current.html;
        if (document.body) document.body.style.userSelect = userSelectRef.current.body;
        document.documentElement.style.scrollBehavior = userSelectRef.current.scrollBehavior;
        userSelectRef.current = null;
      }
    };
  }, [scheduleUpdate, update]);

  const setPageScroll = useCallback((scrollTop) => {
    const root = getPageScroller();
    const nextScrollTop = clamp(scrollTop, 0, metricsRef.current.maxScroll);
    root.scrollTop = nextScrollTop;
    if (nextScrollTop === 0) {
      const previousScrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo({ top: 0, left: window.scrollX, behavior: "auto" });
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
    }
    scheduleUpdate();
  }, [scheduleUpdate]);

  const writeDraggedScroll = (scrollTop) => {
    const root = getPageScroller();
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const nextScrollTop = clamp(scrollTop, 0, maxScroll);
    if (nextScrollTop === 0) {
      root.scrollTop = 0;
      window.scrollTo({ top: 0, left: window.scrollX, behavior: "auto" });
    } else {
      root.scrollTop = nextScrollTop;
      window.scrollTo({ top: nextScrollTop, left: window.scrollX, behavior: "auto" });
    }
    if (frameRef.current) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
    update();
  };

  const scheduleDraggedScroll = (scrollTop) => {
    pendingScrollTopRef.current = scrollTop;
    if (dragFrameRef.current) return;

    dragFrameRef.current = window.requestAnimationFrame(() => {
      dragFrameRef.current = 0;
      const pendingScrollTop = pendingScrollTopRef.current;
      pendingScrollTopRef.current = null;
      if (pendingScrollTop !== null) writeDraggedScroll(pendingScrollTop);
    });
  };

  const finishDrag = () => {
    const drag = dragRef.current;
    if (!drag) return;

    if (dragFrameRef.current) {
      window.cancelAnimationFrame(dragFrameRef.current);
      dragFrameRef.current = 0;
      const pendingScrollTop = pendingScrollTopRef.current;
      pendingScrollTopRef.current = null;
      if (pendingScrollTop !== null) writeDraggedScroll(pendingScrollTop);
    }

    const track = trackRef.current;
    const hasPointerCapture = pointerCaptureRef.current;
    pointerCaptureRef.current = false;
    dragRef.current = null;
    isDraggingRef.current = false;
    if (hasPointerCapture && track?.hasPointerCapture?.(drag.pointerId)) {
      try { track.releasePointerCapture(drag.pointerId); } catch {}
    }

    const fallbackListeners = fallbackListenersRef.current;
    if (fallbackListeners) {
      window.removeEventListener("pointermove", fallbackListeners.move);
      window.removeEventListener("pointerup", fallbackListeners.end);
      window.removeEventListener("pointercancel", fallbackListeners.end);
      fallbackListenersRef.current = null;
    }

    document.documentElement.classList.remove("custom-scrollbar-dragging", "smooth-wheel-active");
    if (userSelectRef.current) {
      document.documentElement.style.userSelect = userSelectRef.current.html;
      if (document.body) document.body.style.userSelect = userSelectRef.current.body;
      document.documentElement.style.scrollBehavior = userSelectRef.current.scrollBehavior;
      userSelectRef.current = null;
    }
    if (track) track.style.cursor = "";
    if (thumbRef.current) thumbRef.current.style.cursor = "grab";
    scheduleUpdate();
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    const metrics = metricsRef.current;
    if (!isDraggingRef.current || !drag || drag.pointerId !== event.pointerId || metrics.usableTrack <= 0) return;
    if (!pointerCaptureRef.current && event.currentTarget !== window) return;

    event.preventDefault();
    const track = trackRef.current;
    if (!track) return;
    const trackRect = track.getBoundingClientRect();
    const thumbTop = clamp(
      drag.startThumbTop + event.clientY - drag.startY,
      0,
      metrics.usableTrack
    );
    const ratio = metrics.usableTrack > 0 ? thumbTop / metrics.usableTrack : 0;
    const scrollTop = event.clientY <= trackRect.top + 4 || ratio <= 0.003
      ? 0
      : event.clientY >= trackRect.bottom || ratio >= 0.998
        ? metrics.maxScroll
        : ratio * metrics.maxScroll;
    if (scrollTop === 0) snapThumbTo(0);
    scheduleDraggedScroll(scrollTop);
  };

  const handlePointerEnd = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!pointerCaptureRef.current && event.currentTarget !== window && event.type !== "lostpointercapture") return;
    finishDrag();
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    const metrics = metricsRef.current;
    if (!track || !metrics.scrollable) return;

    event.preventDefault();
    if (event.target === thumb) {
      const thumbTop = window.scrollY > 1
        ? clamp(currentThumbYRef.current, 0, metrics.usableTrack)
        : 0;
      snapThumbTo(thumbTop);
      const trackRect = track.getBoundingClientRect();
      dragRef.current = { pointerId: event.pointerId, startY: event.clientY, startThumbTop: thumbTop };
      isDraggingRef.current = true;
      if (
        event.clientY <= trackRect.top + 4 ||
        (metrics.usableTrack > 0 && thumbTop / metrics.usableTrack <= 0.003)
      ) {
        scheduleDraggedScroll(0);
      }
      document.documentElement.classList.add("custom-scrollbar-dragging", "smooth-wheel-active");
      userSelectRef.current = {
        html: document.documentElement.style.userSelect,
        body: document.body?.style.userSelect || "",
        scrollBehavior: document.documentElement.style.scrollBehavior,
      };
      document.documentElement.style.userSelect = "none";
      document.documentElement.style.scrollBehavior = "auto";
      if (document.body) document.body.style.userSelect = "none";
      track.style.cursor = "grabbing";
      thumb.style.cursor = "grabbing";

      try {
        if (typeof track.setPointerCapture === "function") {
          track.setPointerCapture(event.pointerId);
          pointerCaptureRef.current = track.hasPointerCapture?.(event.pointerId) ?? true;
        }
      } catch {
        pointerCaptureRef.current = false;
      }

      if (!pointerCaptureRef.current) {
        const fallbackListeners = { move: handlePointerMove, end: handlePointerEnd };
        fallbackListenersRef.current = fallbackListeners;
        window.addEventListener("pointermove", fallbackListeners.move, { passive: false });
        window.addEventListener("pointerup", fallbackListeners.end);
        window.addEventListener("pointercancel", fallbackListeners.end);
      }
      return;
    }

    const trackRect = track.getBoundingClientRect();
    const thumbTop = clamp(
      event.clientY - trackRect.top - metrics.thumbHeight / 2,
      0,
      metrics.usableTrack
    );
    const ratio = metrics.usableTrack > 0 ? thumbTop / metrics.usableTrack : 0;
    const isNearTop = event.clientY <= trackRect.top + 4 || ratio <= 0.003;
    const nextScroll = metrics.usableTrack > 0
      ? (isNearTop ? 0 : ratio * metrics.maxScroll)
      : metrics.scrollTop;
    setPageScroll(nextScroll);
  };

  const handleKeyDown = (event) => {
    const { maxScroll, scrollTop } = metricsRef.current;
    if (maxScroll <= 0) return;

    let nextScroll;
    switch (event.key) {
      case "ArrowUp":
        nextScroll = scrollTop - 40;
        break;
      case "ArrowDown":
        nextScroll = scrollTop + 40;
        break;
      case "PageUp":
        nextScroll = scrollTop - window.innerHeight * 0.9;
        break;
      case "PageDown":
        nextScroll = scrollTop + window.innerHeight * 0.9;
        break;
      case "Home":
        nextScroll = 0;
        break;
      case "End":
        nextScroll = maxScroll;
        break;
      default:
        return;
    }

    event.preventDefault();
    setPageScroll(nextScroll);
  };

  return (
    <div
      ref={trackRef}
      aria-hidden="false"
      className="fixed z-[9999] w-2 touch-none rounded-full pointer-events-none"
      style={{
        top: `${TRACK_EDGE_INSET}px`,
        right: `${TRACK_EDGE_INSET}px`,
        bottom: "8px",
        visibility: "hidden",
        pointerEvents: "none",
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
    >
      <div
        ref={thumbRef}
        role="scrollbar"
        aria-label="Page scrollbar"
        aria-controls="site-scroll-region"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={0}
        aria-valuenow={0}
        tabIndex={-1}
        className="absolute right-0 top-0 w-2 rounded-full bg-[#f97316] hover:bg-[#fb923c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#fb923c] pointer-events-auto"
        style={{ height: 0, transform: "translate3d(0, 0, 0)", cursor: "grab", pointerEvents: "auto" }}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
