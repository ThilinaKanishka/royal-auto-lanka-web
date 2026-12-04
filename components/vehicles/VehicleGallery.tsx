"use client";

import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { lockScroll } from "@/lib/scroll";
import { ChevronLeft, ChevronRight, Close, Expand } from "@/components/ui/icons";

export default function VehicleGallery({ images, name, sold }: { images: string[]; name: string; sold?: boolean }) {
  const t = useTranslations("vehicle.gallery");
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const count = images.length;

  const go = useCallback((dir: number) => setIndex((i) => (i + dir + count) % count), [count]);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lockScroll(false);
    };
  }, [open, go]);

  const swipe = {
    onTouchStart: (e: TouchEvent) => (touchX.current = e.touches[0].clientX),
    onTouchEnd: (e: TouchEvent) => {
      if (touchX.current === null) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      touchX.current = null;
    },
  };

  const alt = (n: number) => t("photoAlt", { name, n });
  const arrow =
    "grid h-12 w-12 place-items-center rounded-full border border-cream/20 bg-ink/50 text-cream backdrop-blur transition-colors hover:border-gold hover:text-gold";

  return (
    <div>
      {/* Main photo */}
      <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-panel" {...swipe}>
        {images.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt={alt(i + 1)}
            fill
            priority={i === 0}
            sizes="(min-width: 1024px) 60vw, 100vw"
            className={`object-cover transition-opacity duration-700 ease-lux ${i === index ? "opacity-100" : "opacity-0"} ${sold ? "grayscale-[0.6]" : ""}`}
          />
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="absolute inset-0 z-10 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-gold"
          aria-label={t("open", { n: index + 1 })}
        />
        <span className="pointer-events-none absolute right-4 bottom-4 z-10 flex items-center gap-2 rounded-full bg-ink/60 px-3 py-1.5 text-xs text-cream backdrop-blur">
          <Expand width={14} height={14} />
          {t("fullscreen")}
        </span>
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label={t("prev")} className={`${arrow} absolute top-1/2 left-3 z-20 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 max-md:opacity-100`}>
              <ChevronLeft />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={t("next")} className={`${arrow} absolute top-1/2 right-3 z-20 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 max-md:opacity-100`}>
              <ChevronRight />
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {count > 1 && (
        <ul className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={alt(i + 1)}
                aria-current={i === index ? "true" : undefined}
                className={`relative block aspect-[16/10] w-full overflow-hidden rounded-lg border transition-all duration-500 ${
                  i === index ? "border-gold opacity-100" : "border-line opacity-55 hover:opacity-90"
                }`}
              >
                <Image src={src} alt="" fill sizes="160px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Full-screen viewer */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={name}
          className="fixed inset-0 z-[95] flex flex-col bg-black/95 backdrop-blur-sm"
          data-lenis-prevent
          {...swipe}
        >
          <div className="flex items-center justify-between px-5 py-4 text-sm text-cream/70">
            <span className="tabular-nums">
              {index + 1} / {count}
            </span>
            <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label={t("close")} className={arrow}>
              <Close />
            </button>
          </div>
          <div className="relative flex-1" onClick={() => setOpen(false)}>
            <Image
              key={images[index]}
              src={images[index]}
              alt={alt(index + 1)}
              fill
              sizes="100vw"
              quality={85}
              className="object-contain p-2 sm:p-8"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          {count > 1 && (
            <div className="flex items-center justify-center gap-6 py-5">
              <button type="button" onClick={() => go(-1)} aria-label={t("prev")} className={arrow}>
                <ChevronLeft />
              </button>
              <button type="button" onClick={() => go(1)} aria-label={t("next")} className={arrow}>
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
