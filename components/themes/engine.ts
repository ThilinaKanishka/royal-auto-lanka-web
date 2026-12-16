"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { AppLocale } from "@/i18n/routing";
import type { Intensity, PublicTheme } from "@/lib/themes";

/** Props every theme animation receives. */
export type AnimProps = {
  theme: PublicTheme;
  locale: AppLocale;
  intensity: Intensity;
  /** phone-sized screen: draw fewer particles */
  mobile: boolean;
  /** tab hidden: stop every loop */
  paused: boolean;
  /** visitor switched the (optional) sound on */
  soundOn: boolean;
};

const INTENSITY: Record<Intensity, number> = { low: 0.5, medium: 1, high: 1.6 };

/** How many particles to draw: base count × intensity, halved on phones. */
export function particleCount(base: number, intensity: Intensity, mobile: boolean) {
  return Math.max(1, Math.round(base * INTENSITY[intensity] * (mobile ? 0.5 : 1)));
}

export const rand = (min: number, max: number) => min + Math.random() * (max - min);

// ---------------------------------------------------------------------------
// Page visibility and screen size
// ---------------------------------------------------------------------------

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}
/** false while the browser tab is hidden. */
export function usePageVisible() {
  return useSyncExternalStore(subscribeVisibility, () => document.visibilityState !== "hidden", () => true);
}

const MOBILE = "(max-width: 767px)";
function subscribeMobile(cb: () => void) {
  const mql = window.matchMedia(MOBILE);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}
export function useIsMobile() {
  return useSyncExternalStore(subscribeMobile, () => window.matchMedia(MOBILE).matches, () => false);
}

// ---------------------------------------------------------------------------
// Canvas loop
// ---------------------------------------------------------------------------

export type Size = { w: number; h: number };
export type Scene = {
  /** dt = seconds since the last frame (capped), t = seconds since start */
  frame(ctx: CanvasRenderingContext2D, dt: number, t: number, size: Size): void;
  resize?(size: Size): void;
};

/**
 * A full-window canvas drawn with requestAnimationFrame. The loop stops while
 * `paused` is true (tab hidden) and the pixel ratio is capped (1.5 on phones)
 * so it stays at 60fps.
 */
export function useCanvasScene(paused: boolean, mobile: boolean, create: (size: Size) => Scene) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const kick = useRef<() => void>(() => {});
  const createRef = useRef(create);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    let size: Size = { w: 0, h: 0 };
    const fit = () => {
      size = { w: window.innerWidth, h: window.innerHeight };
      canvas.width = Math.round(size.w * dpr);
      canvas.height = Math.round(size.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const scene = createRef.current(size);
    let raf = 0;
    let last = 0;
    let t = 0;
    const tick = (now: number) => {
      raf = 0;
      if (pausedRef.current) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      t += dt;
      ctx.clearRect(0, 0, size.w, size.h);
      scene.frame(ctx, dt, t, size);
      raf = requestAnimationFrame(tick);
    };
    kick.current = () => {
      if (!raf && !pausedRef.current) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        fit();
        scene.resize?.(size);
      }, 120);
    };
    window.addEventListener("resize", onResize);
    kick.current();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      kick.current = () => {};
    };
  }, [mobile]);

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused) kick.current();
  }, [paused]);

  return ref;
}
