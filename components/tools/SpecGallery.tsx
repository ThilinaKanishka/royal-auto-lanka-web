"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { lockScroll } from "@/lib/scroll";
import { imageGroup, type SpecImage } from "@/lib/specs";
import { ChevronLeft, ChevronRight, Close, Expand } from "@/components/ui/icons";

export type GallerySource = { key: string; label: string; images: SpecImage[] };
type Group = "exterior" | "interior";

/**
 * Photos of a generation and its grades: a source switch (the generation or
 * one grade), Exterior / Interior tabs, thumbnails and a full-screen viewer.
 * Credits (e.g. for Wikimedia Commons photos) show under the photo.
 */
export default function SpecGallery({ sources, name }: { sources: GallerySource[]; name: string }) {
  const t = useTranslations("tools.specs");
  const tg = useTranslations("vehicle.gallery");
  const usable = sources.filter((s) => s.images.length > 0);
  const [sourceKey, setSourceKey] = useState(usable[0]?.key ?? "");
  const source = usable.find((s) => s.key === sourceKey) ?? usable[0];
  const groups: Record<Group, SpecImage[]> = { exterior: [], interior: [] };
  for (const img of source?.images ?? []) groups[imageGroup(img.category)].push(img);
  const [groupPref, setGroup] = useState<Group>("exterior");
  const group: Group = groups[groupPref].length ? groupPref : groupPref === "exterior" ? "interior" : "exterior";
  const images = groups[group];
  const [indexRaw, setIndex] = useState(0);
  const index = Math.min(indexRaw, Math.max(0, images.length - 1));
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const count = images.length;

  const go = (dir: number) => setIndex((i) => (Math.min(i, count - 1) + dir + count) % count);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    closeRef.current?.focus();
    const step = (dir: number) => setIndex((i) => (Math.min(i, count - 1) + dir + count) % count);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lockScroll(false);
    };
  }, [open, count]);

  if (!source) return null;

  const swipe = {
    onTouchStart: (e: TouchEvent) => (touchX.current = e.touches[0].clientX),
    onTouchEnd: (e: TouchEvent) => {
      if (touchX.current === null) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      touchX.current = null;
    },
  };
  const current = images[index];
  const alt = (img: SpecImage) => `${name}${source.key === "generation" ? "" : ` ${source.label}`}: ${t(`categories.${img.category}`)}`;
  const credit = (img: SpecImage) => [img.credit, img.license].filter(Boolean).join(" · ");
  const arrow =
    "grid h-12 w-12 place-items-center rounded-full border border-cream/20 bg-ink/50 text-cream backdrop-blur transition-colors hover:border-gold hover:text-gold";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label={t("gallery.label")} className="inline-flex rounded-full border border-line p-1">
          {(["exterior", "interior"] as Group[]).map((g) => (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={group === g}
              disabled={!groups[g].length}
              onClick={() => {
                setGroup(g);
                setIndex(0);
              }}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors disabled:opacity-35 ${group === g ? "bg-gold text-ink" : "text-cream/75 hover:text-cream"}`}
            >
              {t(`gallery.${g}`)} <span className="opacity-70">{groups[g].length}</span>
            </button>
          ))}
        </div>
        {usable.length > 1 && (
          <label className="flex items-center gap-2 text-sm text-mist">
            <span>{t("gallery.photosOf")}</span>
            <select
              value={source.key}
              onChange={(e) => {
                setSourceKey(e.target.value);
                setIndex(0);
              }}
              className="field min-h-10 w-auto py-1.5"
            >
              {usable.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {current && (
        <figure>
          <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-panel" {...swipe}>
            <Image key={current.url} src={current.url} alt={alt(current)} fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />
            <button type="button" onClick={() => setOpen(true)} className="absolute inset-0 z-10 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-gold" aria-label={tg("open", { n: index + 1 })} />
            <span className="pointer-events-none absolute right-4 bottom-4 z-10 flex items-center gap-2 rounded-full bg-ink/60 px-3 py-1.5 text-xs text-cream backdrop-blur">
              <Expand width={14} height={14} />
              {tg("fullscreen")}
            </span>
            <span className="pointer-events-none absolute top-4 left-4 z-10 rounded-full bg-ink/60 px-3 py-1 text-xs text-cream backdrop-blur">{t(`categories.${current.category}`)}</span>
            {count > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={tg("prev")} className={`${arrow} absolute top-1/2 left-3 z-20 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 max-md:opacity-100`}>
                  <ChevronLeft />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={tg("next")} className={`${arrow} absolute top-1/2 right-3 z-20 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 max-md:opacity-100`}>
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
          {credit(current) && <figcaption className="mt-2 text-[0.7rem] leading-snug text-mist">{credit(current)}</figcaption>}
        </figure>
      )}

      {count > 1 && (
        <ul className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={alt(img)}
                aria-current={i === index ? "true" : undefined}
                className={`relative block aspect-[16/10] w-full overflow-hidden rounded-lg border transition-all duration-500 ${i === index ? "border-gold opacity-100" : "border-line opacity-55 hover:opacity-90"}`}
              >
                <Image src={img.url} alt="" fill sizes="160px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && current && (
        <div role="dialog" aria-modal="true" aria-label={name} className="fixed inset-0 z-[95] flex flex-col bg-black/95 backdrop-blur-sm" data-lenis-prevent {...swipe}>
          <div className="flex items-center justify-between px-5 py-4 text-sm text-cream/70">
            <span className="tabular-nums">
              {t(`categories.${current.category}`)} · {index + 1} / {count}
            </span>
            <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label={tg("close")} className={arrow}>
              <Close />
            </button>
          </div>
          <div className="relative flex-1" onClick={() => setOpen(false)}>
            <Image key={current.url} src={current.url} alt={alt(current)} fill sizes="100vw" quality={85} className="object-contain p-2 sm:p-8" onClick={(e) => e.stopPropagation()} />
          </div>
          {credit(current) && <p className="px-5 pt-2 text-center text-xs text-cream/60">{credit(current)}</p>}
          <div className="flex items-center justify-center gap-6 py-5">
            {count > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={tg("prev")} className={arrow}>
                  <ChevronLeft />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={tg("next")} className={arrow}>
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
