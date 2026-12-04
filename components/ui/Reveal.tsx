"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Fades + lifts every descendant marked with `data-reveal` as it scrolls into
 * view (slow, luxurious easing). Elements stay visible if motion is reduced.
 */
export default function Reveal({
  children,
  as: Tag = "div",
  className,
  id,
  stagger = 0.12,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  id?: string;
  stagger?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !document.documentElement.classList.contains("js-motion")) return;
    const targets = root.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!targets.length) return;

    gsap.set(targets, { autoAlpha: 0, y: 48 });
    const triggers = ScrollTrigger.batch(targets, {
      start: "top 88%",
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          autoAlpha: 1,
          y: 0,
          duration: 1.4,
          ease: "expo.out",
          stagger,
          overwrite: true,
        }),
    });
    return () => {
      triggers.forEach((t) => t.kill());
      gsap.set(targets, { clearProps: "opacity,visibility,transform" });
    };
  }, [stagger]);

  return (
    <Tag ref={ref} className={className} id={id}>
      {children}
    </Tag>
  );
}
