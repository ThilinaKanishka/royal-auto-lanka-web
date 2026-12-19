"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-content";
import { lockScroll } from "@/lib/scroll";
import { batteryGaugeValue, type BatteryCheck } from "@/lib/battery";
import { ArrowRight, Close } from "@/components/ui/icons";

function formatDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-LK`, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

/** Colour of the gauge: green when healthy, amber in the middle, red when weak. */
const tone = (v: number) => (v >= 75 ? "#34d399" : v >= 50 ? "#fbbf24" : "#f87171");

export default function BatteryHealthCard({ check, fuel, articleHref }: { check: BatteryCheck; fuel: "hybrid" | "electric"; articleHref?: string }) {
  const t = useTranslations("battery");
  const locale = useLocale() as AppLocale;
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const value = batteryGaugeValue(check);
  const notes = tr(check.notes, locale);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lockScroll(false);
    };
  }, [open]);

  // Half-circle gauge, 0 at the left, 100 at the right
  const r = 80;
  const half = Math.PI * r;
  const headline =
    check.sohPercent !== null
      ? t("health", { value: check.sohPercent })
      : check.capacityBars !== null
        ? t("barsValue", { bars: check.capacityBars })
        : check.hybridResult
          ? t(`results.${check.hybridResult}`)
          : "";

  return (
    <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6" aria-labelledby="battery-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="battery-heading" className="eyebrow">{t("heading")}</h2>
        <p className="text-xs text-mist">{t("checked", { date: formatDate(check.checkedOn, locale) })}</p>
      </div>

      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        {value !== null && (
          <div className="relative w-48 shrink-0" role="img" aria-label={`${t("heading")}: ${headline}`}>
            <svg viewBox="0 0 200 110" className="w-full">
              <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" className="text-cream/10" />
              <path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke={tone(value)}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={half}
                strokeDashoffset={half * (1 - Math.min(100, Math.max(0, value)) / 100)}
              />
            </svg>
            <p className="absolute inset-x-0 bottom-1 text-center font-display text-2xl text-cream">{headline}</p>
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-3 text-sm">
          {fuel === "electric" && check.capacityBars !== null && (
            <div>
              <p className="text-mist">{t("bars")}</p>
              <div className="mt-1.5 flex gap-1" aria-label={t("barsValue", { bars: check.capacityBars })}>
                {Array.from({ length: 12 }, (_, i) => (
                  <span key={i} className={`h-5 flex-1 rounded-sm ${i < check.capacityBars! ? "bg-emerald-400" : "bg-cream/10"}`} />
                ))}
              </div>
              <p className="mt-1 text-xs text-mist">{t("barsValue", { bars: check.capacityBars })}</p>
            </div>
          )}
          {fuel === "hybrid" && check.hybridResult && (
            <p>
              <span className="text-mist">{t("result")}: </span>
              {t(`results.${check.hybridResult}`)}
            </p>
          )}
          {check.sohPercent !== null && (check.capacityBars !== null || check.hybridResult) && (
            <p>
              <span className="text-mist">{t("soh")}: </span>
              {check.sohPercent}%
            </p>
          )}
          {notes && <p className="whitespace-pre-line text-cream/80">{notes}</p>}
        </div>

        {check.photo && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t("openPhoto")}
            className="relative h-24 w-32 shrink-0 overflow-hidden rounded-lg border border-line transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-gold"
          >
            <Image src={check.photo} alt="" fill sizes="128px" className="object-cover" />
          </button>
        )}
      </div>

      {articleHref && (
        <Link href={articleHref} className="group mt-5 inline-flex items-center gap-2 text-sm text-gold hover:text-gold-light">
          {t("guide")}
          <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
        </Link>
      )}

      {open && check.photo && (
        <div role="dialog" aria-modal="true" aria-label={t("photoLabel")} className="fixed inset-0 z-[95] flex flex-col bg-black/95 backdrop-blur-sm" data-lenis-prevent>
          <div className="flex items-center justify-between px-5 py-4 text-sm text-cream/80">
            <span>{t("photoLabel")}</span>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("close")}
              className="grid h-12 w-12 place-items-center rounded-full border border-cream/20 bg-ink/50 text-cream hover:border-gold hover:text-gold"
            >
              <Close />
            </button>
          </div>
          <div className="relative flex-1" onClick={() => setOpen(false)}>
            <Image src={check.photo} alt={t("photoLabel")} fill sizes="100vw" quality={85} className="object-contain p-2 sm:p-8" onClick={(e) => e.stopPropagation()} />
          </div>
        </div>
      )}
    </section>
  );
}
