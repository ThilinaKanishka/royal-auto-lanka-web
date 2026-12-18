"use client";

import { useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";

/** Horizontal, swipeable row of story cards with arrow buttons (scroll snap, no autoplay). */
export default function StorySlider({ children }: { children: ReactNode }) {
  const t = useTranslations("stories");
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-slide]");
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? el.clientWidth * 0.8) + 24), behavior: "smooth" });
  };
  const arrow = "grid h-12 w-12 place-items-center rounded-full border border-line text-cream transition-colors hover:border-gold hover:text-gold";

  return (
    <div>
      <div ref={track} className="-mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:px-8" role="region" aria-label={t("heading")} tabIndex={0} data-lenis-prevent-wheel>
        {children}
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={() => scroll(-1)} aria-label={t("prev")} className={arrow}>
          <ChevronLeft />
        </button>
        <button type="button" onClick={() => scroll(1)} aria-label={t("next")} className={arrow}>
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
