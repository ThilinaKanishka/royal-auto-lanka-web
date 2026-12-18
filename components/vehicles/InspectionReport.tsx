"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { tr } from "@/lib/i18n-content";
import { lockScroll } from "@/lib/scroll";
import {
  INSPECTION_ITEMS,
  PAINT_PANELS,
  TYRE_POSITIONS,
  inspectionScore,
  type Inspection,
  type InspectionItemKey,
  type InspectionStatus,
} from "@/lib/inspection";
import { Check, ChevronLeft, ChevronRight, Close, Cross, Info } from "@/components/ui/icons";

const STATUS_STYLE: Record<InspectionStatus, { chip: string; print: string }> = {
  pass: { chip: "border-emerald-400/60 bg-emerald-500/15 text-emerald-200", print: "border-emerald-700 text-emerald-800" },
  attention: { chip: "border-amber-400/60 bg-amber-500/15 text-amber-200", print: "border-amber-700 text-amber-800" },
  fail: { chip: "border-red-400/60 bg-red-500/15 text-red-200", print: "border-red-700 text-red-800" },
};

/** Formats YYYY-MM-DD in the visitor's language (Sri Lanka time; dates have no time part). */
function formatDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-LK`, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

export default function InspectionReport({ inspection, print = false }: { inspection: Inspection; print?: boolean }) {
  const t = useTranslations("inspection");
  const locale = useLocale() as AppLocale;
  const score = inspectionScore(inspection.items);

  // Every photo in one list, so the viewer can move through all of them
  const photos = useMemo(
    () => INSPECTION_ITEMS.flatMap((k) => inspection.items[k].photos.map((src, i) => ({ src, item: k, n: i + 1 }))),
    [inspection.items],
  );
  const [open, setOpen] = useState<number | null>(null);

  const paintRows = PAINT_PANELS.filter((p) => inspection.paint[p] !== undefined);
  const tyreRows = TYRE_POSITIONS.filter((p) => inspection.tyres[p]);
  const d = inspection.documents;
  const hasDocs = d.registration !== null || d.owners !== null || d.originalBook !== null;

  const card = print ? "rounded-lg border border-neutral-300 p-4 break-inside-avoid" : "rounded-2xl border border-line bg-panel p-5 sm:p-6";
  const muted = print ? "text-neutral-600" : "text-mist";
  const yesNo = (v: boolean | null) => (v === null ? "—" : v ? t("yes") : t("no"));

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className={`${card} flex flex-col gap-5 sm:flex-row sm:items-center`}>
        <ScoreRing score={score.score} print={print} label={t("score")} />
        <div className="min-w-0 flex-1">
          <p className={`text-sm ${muted}`}>{t("summary", { pass: score.pass, attention: score.attention, fail: score.fail })}</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className={muted}>{t("inspector")}</dt>
              <dd className="mt-0.5">{inspection.inspectorName}</dd>
            </div>
            {inspection.inspectedOn && (
              <div>
                <dt className={muted}>{t("date")}</dt>
                <dd className="mt-0.5">{formatDate(inspection.inspectedOn, locale)}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Items */}
      <ul className={`grid gap-3 ${print ? "grid-cols-2" : "sm:grid-cols-2"}`}>
        {INSPECTION_ITEMS.map((k) => {
          const item = inspection.items[k];
          const note = tr(item.note, locale);
          const status = item.status;
          return (
            <li key={k} className={card}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-medium">{t(`items.${k}`)}</h3>
                {status && (
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${print ? STATUS_STYLE[status].print : STATUS_STYLE[status].chip}`}>
                    {status === "pass" ? <Check width={13} height={13} aria-hidden="true" /> : status === "fail" ? <Cross width={13} height={13} aria-hidden="true" /> : <Info width={13} height={13} aria-hidden="true" />}
                    {t(`status.${status}`)}
                  </span>
                )}
              </div>
              {note && <p className={`mt-2 text-sm whitespace-pre-line ${print ? "text-neutral-800" : "text-cream/80"}`}>{note}</p>}

              {item.photos.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.photos.map((src, i) => {
                    const index = photos.findIndex((p) => p.src === src && p.item === k);
                    return print ? (
                      // eslint-disable-next-line @next/next/no-img-element -- printed report: plain images print most reliably
                      <img key={src} src={src} alt={t("openPhoto", { item: t(`items.${k}`), n: i + 1 })} className="h-20 w-28 rounded object-cover" />
                    ) : (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setOpen(index)}
                        aria-label={t("openPhoto", { item: t(`items.${k}`), n: i + 1 })}
                        className="relative h-16 w-24 overflow-hidden rounded-lg border border-line transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-gold"
                      >
                        <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                      </button>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Measurements */}
      {(paintRows.length > 0 || tyreRows.length > 0 || hasDocs) && (
        <div className={`grid gap-4 ${print ? "grid-cols-2" : "lg:grid-cols-3"}`}>
          {paintRows.length > 0 && (
            <div className={card}>
              <h3 className="font-medium">{t("paintHeading")}</h3>
              <p className={`mt-1 text-xs ${muted}`}>{t("paintHint")}</p>
              <table className="mt-3 w-full text-sm">
                <tbody>
                  {paintRows.map((p) => (
                    <tr key={p} className={print ? "border-b border-neutral-200" : "border-b border-line"}>
                      <th scope="row" className={`py-2 pr-3 text-left font-normal ${muted}`}>{t(`panels.${p}`)}</th>
                      <td className="py-2 text-right tabular-nums">{inspection.paint[p]} µm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tyreRows.length > 0 && (
            <div className={card}>
              <h3 className="font-medium">{t("tyresHeading")}</h3>
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className={muted}>
                    <th scope="col" className="py-1 text-left font-normal"><span className="sr-only">{t("tyresHeading")}</span></th>
                    <th scope="col" className="py-1 text-right font-normal">{t("treadDepth")}</th>
                    <th scope="col" className="py-1 text-right font-normal">{t("tyreYear")}</th>
                  </tr>
                </thead>
                <tbody>
                  {tyreRows.map((p) => {
                    const tyre = inspection.tyres[p]!;
                    return (
                      <tr key={p} className={print ? "border-t border-neutral-200" : "border-t border-line"}>
                        <th scope="row" className={`py-2 pr-3 text-left font-normal ${muted}`}>{t(`positions.${p}`)}</th>
                        <td className="py-2 text-right tabular-nums">{tyre.treadMm !== null ? t("mm", { value: tyre.treadMm }) : "—"}</td>
                        <td className="py-2 text-right tabular-nums">{tyre.year ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {hasDocs && (
            <div className={card}>
              <h3 className="font-medium">{t("documentsHeading")}</h3>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className={muted}>{t("registration")}</dt>
                  <dd>{yesNo(d.registration)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className={muted}>{t("owners")}</dt>
                  <dd>{d.owners ?? "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className={muted}>{t("originalBook")}</dt>
                  <dd>{yesNo(d.originalBook)}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      )}

      <p className={`text-xs ${muted}`}>{t("disclaimer")}</p>

      {!print && open !== null && photos[open] && (
        <PhotoViewer photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} labelFor={(p) => t("openPhoto", { item: t(`items.${p.item}`), n: p.n })} />
      )}
    </div>
  );
}

function ScoreRing({ score, print, label }: { score: number; print: boolean; label: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-28 w-28 shrink-0" role="img" aria-label={`${label}: ${score}/100`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="8" className={print ? "stroke-neutral-200" : "stroke-cream/10"} />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className={print ? "stroke-amber-700" : "stroke-gold"} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className={`font-display text-3xl leading-none ${print ? "" : "text-gold-light"}`}>{score}</p>
          <p className={`mt-1 text-[0.65rem] ${print ? "text-neutral-600" : "text-mist"}`}>{label}</p>
        </div>
      </div>
    </div>
  );
}

type Photo = { src: string; item: InspectionItemKey; n: number };

function PhotoViewer({ photos, index, onIndex, onClose, labelFor }: { photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void; labelFor: (p: Photo) => string }) {
  const t = useTranslations("inspection");
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const count = photos.length;
  const go = useCallback((dir: number) => onIndex((index + dir + count) % count), [index, count, onIndex]);

  useEffect(() => {
    lockScroll(true);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lockScroll(false);
    };
  }, [go, onClose]);

  const arrow = "grid h-12 w-12 place-items-center rounded-full border border-cream/20 bg-ink/50 text-cream backdrop-blur transition-colors hover:border-gold hover:text-gold";
  const photo = photos[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={labelFor(photo)}
      className="fixed inset-0 z-[95] flex flex-col bg-black/95 backdrop-blur-sm"
      data-lenis-prevent
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4 text-sm text-cream/80">
        <span>
          {labelFor(photo)} <span className="ml-2 text-cream/50 tabular-nums">{index + 1} / {count}</span>
        </span>
        <button ref={closeRef} type="button" onClick={onClose} aria-label={t("close")} className={arrow}>
          <Close />
        </button>
      </div>
      <div className="relative flex-1" onClick={onClose}>
        <Image key={photo.src} src={photo.src} alt={labelFor(photo)} fill sizes="100vw" quality={85} className="object-contain p-2 sm:p-8" onClick={(e) => e.stopPropagation()} />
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
  );
}
