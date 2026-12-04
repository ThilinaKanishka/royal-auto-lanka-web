"use client";

import type Lenis from "lenis";

let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

export function getLenis() {
  return lenis;
}

/** Smoothly scroll to an element id (e.g. "about") or to the top (0). */
export function scrollToTarget(target: string | number, immediate = false) {
  if (typeof target === "string") {
    const el = document.getElementById(target.replace(/^#/, ""));
    if (!el) return false;
    if (lenis) lenis.scrollTo(el, { offset: -72, duration: 1.6, immediate });
    else el.scrollIntoView({ behavior: immediate ? "auto" : "smooth", block: "start" });
    return true;
  }
  if (lenis) lenis.scrollTo(target, { immediate, force: true });
  else window.scrollTo({ top: target, behavior: immediate ? "auto" : "smooth" });
  return true;
}

/** Pause / resume page scrolling (menus, lightbox, splash). */
export function lockScroll(locked: boolean) {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.style.overflow = locked ? "hidden" : "";
}
