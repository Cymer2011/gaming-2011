"use client";

import { useEffect, useRef } from "react";

const INSET = 16;
const MIN_THUMB_HEIGHT = 48;

function getScrollPosition(source) {
  const documentScroller = document.scrollingElement || document.documentElement;
  return source ? source.scrollTop : window.scrollY || documentScroller.scrollTop || 0;
}

function scrollToPosition(source, top) {
  if (source) source.scrollTop = top;
  else window.scrollTo({ top, left: window.scrollX, behavior: "auto" });
}

function findScrollableContainer() {
  let bestMatch = null;
  let largestOverflow = 0;

  for (const element of document.querySelectorAll("body *")) {
    const style = window.getComputedStyle(element);
    const overflow = element.scrollHeight - element.clientHeight;
    if (/(auto|scroll|overlay)/.test(style.overflowY) && overflow > largestOverflow + 1) {
      bestMatch = element;
      largestOverflow = overflow;
    }
  }
  return bestMatch;
}

export default function CustomScrollbar() {
  const thumbRef = useRef(null);
  const frameRef = useRef(0);
  const sourceRef = useRef(null);
  const pendingContainerRef = useRef(null);
  const geometryRef = useRef({ maxScroll: 0, maxThumbOffset: 0, source: null, scrollTop: 0, viewportHeight: 0 });
  const dragRef = useRef(null);

  useEffect(() => {
    const thumb = thumbRef.current;
    if (!thumb) return undefined;
    let containerScanDirty = true;
    let cachedContainer = null;

    const update = () => {
      frameRef.current = 0;
      const documentScroller = document.scrollingElement || document.documentElement;
      const documentHeight = Math.max(
        documentScroller.scrollHeight,
        document.documentElement.scrollHeight
      );
      const documentViewportHeight = documentScroller.clientHeight || window.innerHeight;
      const documentMaxScroll = Math.max(0, documentHeight - documentViewportHeight);
      let source = sourceRef.current;

      const pendingContainer = pendingContainerRef.current;
      pendingContainerRef.current = null;
      if (
        pendingContainer &&
        pendingContainer.isConnected &&
        pendingContainer.scrollHeight > pendingContainer.clientHeight + 1
      ) {
        cachedContainer = pendingContainer;
        source = pendingContainer;
        sourceRef.current = pendingContainer;
        resizeObserver?.observe(pendingContainer);
      }

      if (source && (!source.isConnected || source.scrollHeight <= source.clientHeight + 1)) {
        source = null;
        sourceRef.current = null;
      }
      if (!source && documentMaxScroll <= 1) {
        if (containerScanDirty) {
          cachedContainer = findScrollableContainer();
          containerScanDirty = false;
          if (cachedContainer) resizeObserver?.observe(cachedContainer);
        }
        if (cachedContainer?.isConnected && cachedContainer.scrollHeight > cachedContainer.clientHeight + 1) {
          source = cachedContainer;
          sourceRef.current = source;
        } else {
          cachedContainer = null;
        }
      } else if (documentMaxScroll > 1 && !source) {
        sourceRef.current = null;
      }

      const viewportHeight = source ? source.clientHeight : documentViewportHeight;
      const pageHeight = source
        ? source.scrollHeight
        : documentHeight;
      const trackHeight = Math.max(0, documentViewportHeight - INSET * 2);
      const maxScroll = Math.max(0, pageHeight - viewportHeight);
      const scrollable = maxScroll > 1 && trackHeight > 0;
      const proportionalHeight = pageHeight > 0 ? trackHeight * (viewportHeight / pageHeight) : trackHeight;
      const thumbHeight = scrollable
        ? Math.min(trackHeight, Math.max(Math.min(MIN_THUMB_HEIGHT, trackHeight), proportionalHeight))
        : trackHeight;
      const maxThumbOffset = Math.max(0, trackHeight - thumbHeight);
      const scrollTop = Math.min(maxScroll, Math.max(0, getScrollPosition(source)));
      const thumbTop = maxScroll > 0 ? (scrollTop / maxScroll) * maxThumbOffset : 0;

      geometryRef.current = { maxScroll, maxThumbOffset, source, scrollTop, viewportHeight };
      thumb.style.display = scrollable ? "block" : "none";
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translate3d(0, ${thumbTop}px, 0)`;
      thumb.setAttribute("aria-valuemax", String(Math.round(maxScroll)));
      thumb.setAttribute("aria-valuenow", String(Math.round(scrollTop)));
    };

    const scheduleUpdate = () => {
      if (!frameRef.current) frameRef.current = window.requestAnimationFrame(update);
    };

    const handleWindowScroll = () => {
      sourceRef.current = null;
      scheduleUpdate();
    };

    const handleContainerScroll = (event) => {
      const source = event.target;
      if (source instanceof HTMLElement && source !== document.body && source !== document.documentElement) {
        pendingContainerRef.current = source;
      }
      scheduleUpdate();
    };

    const scheduleFromResize = () => {
      containerScanDirty = true;
      scheduleUpdate();
    };
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleFromResize);
    resizeObserver?.observe(document.documentElement);
    if (document.body) resizeObserver?.observe(document.body);

    const mutationObserver = new MutationObserver((mutations) => {
      const affectsPage = mutations.some((mutation) => {
        const target = mutation.target instanceof Element
          ? mutation.target
          : mutation.target.parentElement;
        return !target?.closest(".custom-scrollbar");
      });
      if (!affectsPage) return;
      containerScanDirty = true;
      if (sourceRef.current && !sourceRef.current.isConnected) sourceRef.current = null;
      scheduleUpdate();
    });
    if (document.body) {
      mutationObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["class", "style"],
        childList: true,
        subtree: true,
      });
    }

    scheduleUpdate();
    window.addEventListener("scroll", handleWindowScroll, { passive: true });
    window.addEventListener("resize", scheduleFromResize, { passive: true });
    document.addEventListener("scroll", handleContainerScroll, true);
    document.addEventListener("load", scheduleFromResize, true);

    return () => {
      window.removeEventListener("scroll", handleWindowScroll);
      window.removeEventListener("resize", scheduleFromResize);
      document.removeEventListener("scroll", handleContainerScroll, true);
      document.removeEventListener("load", scheduleFromResize, true);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
      document.documentElement.classList.remove("smooth-wheel-active");
      document.documentElement.classList.remove("custom-scrollbar-dragging");
    };
  }, []);

  const stopDragging = (event) => {
    const drag = dragRef.current;
    if (!drag || (event && event.pointerId !== drag.pointerId)) return;

    dragRef.current = null;
    thumbRef.current?.classList.remove("is-dragging");
    document.documentElement.classList.remove("smooth-wheel-active");
    document.documentElement.classList.remove("custom-scrollbar-dragging");
    if (event?.currentTarget?.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0 || geometryRef.current.maxScroll <= 0) return;

    event.preventDefault();
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startScroll: geometryRef.current.scrollTop,
      source: geometryRef.current.source,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add("is-dragging");
    document.documentElement.classList.add("smooth-wheel-active");
    document.documentElement.classList.add("custom-scrollbar-dragging");
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    const { maxScroll, maxThumbOffset } = geometryRef.current;
    if (!drag || drag.pointerId !== event.pointerId || maxThumbOffset <= 0) return;

    event.preventDefault();
    const distance = event.clientY - drag.startY;
    const scrollDistance = (distance / maxThumbOffset) * maxScroll;
    const nextScroll = Math.min(maxScroll, Math.max(0, drag.startScroll + scrollDistance));
    scrollToPosition(drag.source, nextScroll);
  };

  const handleKeyDown = (event) => {
    const { maxScroll, source, scrollTop, viewportHeight } = geometryRef.current;
    if (maxScroll <= 0) return;

    const current = scrollTop;
    let next;
    switch (event.key) {
      case "ArrowUp":
        next = current - 40;
        break;
      case "ArrowDown":
        next = current + 40;
        break;
      case "PageUp":
        next = current - viewportHeight * 0.9;
        break;
      case "PageDown":
        next = current + viewportHeight * 0.9;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = maxScroll;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextPosition = Math.min(maxScroll, Math.max(0, next));
    geometryRef.current.scrollTop = nextPosition;
    scrollToPosition(source, nextPosition);
  };

  return (
    <div className="custom-scrollbar" aria-hidden="false">
      <div
        ref={thumbRef}
        className="custom-scrollbar__thumb"
        style={{ display: "none" }}
        role="scrollbar"
        aria-label="Page scroll position"
        aria-controls="site-scroll-region"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={0}
        aria-valuenow={0}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onLostPointerCapture={stopDragging}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
