"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { scrollToTarget, setLenis } from "@/lib/scroll";
import { useIntro } from "@/components/intro/IntroContext";

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger animations
 * stay perfectly in sync. Disabled for visitors who prefer reduced motion.
 */
export default function SmoothScroll() {
  const pathname = usePathname();
  const { introDone } = useIntro();
  const lenisRef = useRef<Lenis | null>(null);
  const firstPath = useRef(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.35,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;
    setLenis(lenis);

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, []);

  // Freeze scrolling while the logo intro plays
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (introDone) lenis.start();
    else lenis.stop();
  }, [introDone]);

  // New page: jump to the top (or to the #section in the URL) and re-measure triggers
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
    } else {
      scrollToTarget(0, true);
    }
    const hash = window.location.hash;
    const id = window.setTimeout(() => {
      ScrollTrigger.refresh();
      if (hash) scrollToTarget(hash, true);
    }, 120);
    return () => window.clearTimeout(id);
  }, [pathname]);

  return null;
}
