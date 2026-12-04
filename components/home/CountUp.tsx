"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { formatNumber } from "@/lib/vehicles";

/** Number that counts up from 0 when it scrolls into view. */
export default function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const counter = { n: 0 };
    const render = () => (el.textContent = formatNumber(Math.round(counter.n)) + suffix);
    render();
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 90%",
      once: true,
      onEnter: () => gsap.to(counter, { n: value, duration: 2.6, ease: "power3.out", onUpdate: render }),
    });
    return () => {
      st.kill();
      el.textContent = formatNumber(value) + suffix;
    };
  }, [value, suffix]);

  return (
    <span ref={ref} className="tabular-nums">
      {formatNumber(value) + suffix}
    </span>
  );
}
