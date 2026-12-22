"use client";

import { useEffect, useRef, useState } from "react";

export default function ScrollReveal({ children, className = "", delay = 0, as: Element = "div" }) {
  const elementRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(element);

    const showImmediatelyForReducedMotion = () => {
      if (!reducedMotion.matches) return;
      setIsVisible(true);
      observer.disconnect();
    };
    reducedMotion.addEventListener?.("change", showImmediatelyForReducedMotion);

    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener?.("change", showImmediatelyForReducedMotion);
    };
  }, []);

  return (
    <Element
      ref={elementRef}
      className={`scroll-reveal${isVisible ? " is-visible" : ""}${className ? ` ${className}` : ""}`}
      style={{ transitionDelay: `${Math.max(0, delay)}ms` }}
    >
      {children}
    </Element>
  );
}
