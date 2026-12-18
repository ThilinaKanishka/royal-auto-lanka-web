"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { tr } from "@/lib/i18n-content";
import { newYearClock, sriLankaTime, type Dansala, type Nakath, type PublicTheme } from "@/lib/themes";
import { ThemeArt } from "./assets";
import { DansalaIcon } from "./art/poson";
import { KeviliIcon, KevumIcon, RabanIcon } from "./art/avurudu";

const LANG_TAG: Record<AppLocale, string> = { en: "en-GB", si: "si-LK", ta: "ta-LK" };

/**
 * Thin greeting bar above the navbar. Its height is published as
 * --theme-banner-h so the navbar and page move down to make room.
 */
export default function Banner({ theme, locale, onClose }: { theme: PublicTheme; locale: AppLocale; onClose: () => void }) {
  const t = useTranslations("season");
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const html = document.documentElement;
    const set = () => html.style.setProperty("--theme-banner-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      html.style.removeProperty("--theme-banner-h");
    };
  }, []);

  const text = tr(theme.bannerText, locale);
  const link = theme.bannerLink;
  const greeting = link ? <BannerLink href={link}>{text}</BannerLink> : <span>{text}</span>;

  return (
    <div ref={ref} className="season-banner" role="region" aria-label={t("label")}>
      <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-4 py-1.5 sm:px-8">
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-center">
          {theme.kind === "avurudu" && <ThemeArt theme="avurudu" name="raban" className="season-banner-icon avu-raban" fallback={<RabanIcon className="season-banner-icon avu-raban" />} />}
          {theme.kind === "newyear" ? <NewYearLine greeting={greeting} /> : <span className="font-medium">{greeting}</span>}
          {theme.kind === "avurudu" && theme.nakath.length > 0 && <NextNakath list={theme.nakath} locale={locale} />}
          {theme.kind === "poson" && theme.dansala && <DansalaInfo d={theme.dansala} locale={locale} />}
          {theme.kind === "avurudu" && <ThemeArt theme="avurudu" name="kevum" className="season-banner-icon" fallback={<KevumIcon className="season-banner-icon" />} />}
        </div>
        <button type="button" onClick={onClose} aria-label={t("close")} title={t("close")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function BannerLink({ href, children }: { href: string; children: ReactNode }) {
  const cls = "underline decoration-[var(--season-accent)] decoration-2 underline-offset-4 hover:text-gold-light";
  if (href.startsWith("https://")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {children}
      </a>
    );
  }
  // "/en/…" already carries a language; "/inventory" gets the visitor's language
  if (/^\/(en|si|ta)(\/|$|\?|#)/.test(href)) {
    return (
      <a href={href} className={cls}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

/**
 * New Year: the year being welcomed in shimmering gold, then the greeting.
 * On 31 December a live countdown to midnight (Sri Lanka time) shows instead
 * of the greeting; at midnight it changes to the greeting by itself.
 */
function NewYearLine({ greeting }: { greeting: ReactNode }) {
  const t = useTranslations("season");
  const [now, setNow] = useState(() => Date.now());
  const { year, midnight, countdown } = newYearClock(now);
  useEffect(() => {
    if (!countdown) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [countdown]);

  let text: ReactNode = greeting;
  if (countdown && midnight) {
    const left = Math.max(0, Math.ceil((midnight - now) / 1000));
    text = (
      <span className="tabular-nums" aria-live="off">
        {t("newYearIn", { h: Math.floor(left / 3600), m: Math.floor((left % 3600) / 60), s: left % 60 })}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-2.5 font-medium">
      <span className="ny-year" data-text={year}>
        {year}
      </span>
      {text}
    </span>
  );
}

/** The next auspicious time with a live countdown. */
function NextNakath({ list, locale }: { list: Nakath[]; locale: AppLocale }) {
  const t = useTranslations("season");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const next = list.find((n) => sriLankaTime(n.at) > now);
  if (!next) return null;
  const left = Math.floor((sriLankaTime(next.at) - now) / 1000);
  const d = Math.floor(left / 86_400);
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = `${pad(Math.floor((left % 86_400) / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
  const when = new Intl.DateTimeFormat(LANG_TAG[locale], { timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(sriLankaTime(next.at));

  return (
    <span className="season-chip">
      <span className="text-cream/70">{t("nextNakath")}:</span> {tr(next.name, locale)} <span className="text-cream/70">({when})</span>{" "}
      <ThemeArt theme="avurudu" name="avurudu-kevili" className="season-banner-kevili" fallback={<KeviliIcon className="season-banner-kevili" />} />
      <span className="font-semibold tabular-nums text-[var(--season-accent)]" aria-live="off">
        {d > 0 ? `${t("days", { n: d })} ` : ""}
        {clock}
      </span>
    </span>
  );
}

function DansalaInfo({ d, locale }: { d: Dansala; locale: AppLocale }) {
  const t = useTranslations("season");
  const fmtTime = (hm: string) => new Intl.DateTimeFormat(LANG_TAG[locale], { timeZone: "Asia/Colombo", hour: "numeric", minute: "2-digit" }).format(sriLankaTime(`${d.date}T${hm}`));
  const date = new Intl.DateTimeFormat(LANG_TAG[locale], { timeZone: "UTC", day: "numeric", month: "long" }).format(new Date(`${d.date}T00:00:00Z`));
  const time = d.from ? (d.to ? `${fmtTime(d.from)} – ${fmtTime(d.to)}` : t("from", { time: fmtTime(d.from) })) : "";
  return (
    <span className="season-chip">
      {/* only rendered when the admin has filled in the dansala details */}
      <ThemeArt theme="poson" name="dansala" className="season-banner-dansala" fallback={<DansalaIcon className="season-banner-dansala" />} />
      <span className="text-cream/70">{t("dansala")}:</span> {tr(d.place, locale)} · {date}
      {time ? ` · ${time}` : ""}
    </span>
  );
}
