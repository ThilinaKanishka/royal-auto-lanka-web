"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Vehicle } from "@/lib/vehicles";
import {
  QUESTIONS,
  QUESTION_ORDER,
  answersFromQuery,
  answersToQuery,
  findMatches,
  stockMatches,
  type Answers,
  type FinderCandidate,
  type FinderSettings,
  type QuestionKey,
} from "@/lib/car-finder";
import VehicleCard from "@/components/vehicles/VehicleCard";
import { ArrowLeft, ArrowRight, Check, LinkIcon, WhatsApp } from "@/components/ui/icons";

type Props = { candidates: FinderCandidate[]; settings: FinderSettings; vehicles: Vehicle[] };

export default function CarFinder({ candidates, settings, vehicles }: Props) {
  const t = useTranslations("tools.finder");
  const tb = useTranslations("tools.specs.body");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [done, setDone] = useState<Answers | null>(null);
  const [copied, setCopied] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // A shared result link opens straight on the results
  useEffect(() => {
    const shared = answersFromQuery(new URLSearchParams(window.location.search));
    if (shared) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the URL once after hydration
      setAnswers(shared);
      setDone(shared);
    }
  }, []);

  // Move focus to the new question / the results, for keyboard and screen reader users
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [step, done]);

  const matches = useMemo(() => (done ? findMatches(candidates, done, settings) : []), [candidates, done, settings]);

  const key = QUESTION_ORDER[step];
  function choose(q: QuestionKey, value: string) {
    const next = { ...answers, [q]: value } as Partial<Answers>;
    setAnswers(next);
    if (step < QUESTION_ORDER.length - 1) {
      setStep(step + 1);
      return;
    }
    const full = next as Answers;
    setDone(full);
    window.history.replaceState(null, "", `${window.location.pathname}?${answersToQuery(full)}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function restart() {
    setAnswers({});
    setDone(null);
    setStep(0);
    window.history.replaceState(null, "", window.location.pathname);
  }

  const shareUrl = done && typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}?${answersToQuery(done)}` : "";

  // ---------------------------------------------------------------- Results
  if (done) {
    return (
      <div>
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 ref={headingRef} tabIndex={-1} className="display-md caps outline-none">{t("resultsHeading")}</h2>
            <p className="mt-2 text-mist">{t("resultsIntro")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`https://wa.me/?text=${encodeURIComponent(`${t("shareText")} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
              <WhatsApp width={20} height={20} />
              <span className="btn-label">{t("shareWhatsapp")}</span>
            </a>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2500);
                } catch {}
              }}
              className="btn btn-ghost"
            >
              {copied ? <Check /> : <LinkIcon />}
              <span className="btn-label">{copied ? t("copied") : t("copyLink")}</span>
            </button>
          </div>
        </div>

        {matches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl">{t("noMatches")}</p>
            <Link href="/find-a-vehicle" className="btn btn-gold mt-6">
              <span className="btn-label">{t("findForMe")}</span>
            </Link>
          </div>
        ) : (
          <ol className="space-y-10">
            {matches.map((m, i) => {
              const c = m.candidate;
              const stock = stockMatches(vehicles, c);
              return (
                <li key={c.modelSlug} className="overflow-hidden rounded-2xl border border-line bg-panel">
                  <div className="grid gap-0 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <div className="relative aspect-[16/10] bg-ink md:aspect-auto md:min-h-64">
                      {c.cover && <Image src={c.cover} alt={`${c.brand} ${c.model}`} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />}
                      <span className="absolute top-4 left-4 grid h-10 w-10 place-items-center rounded-full bg-gold font-display text-lg text-ink">{i + 1}</span>
                    </div>
                    <div className="p-5 sm:p-7">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="eyebrow">{c.brand}</p>
                          <h3 className="mt-1 font-display text-2xl sm:text-3xl">{c.model}</h3>
                          <p className="mt-1 text-sm text-mist">
                            {[c.label, c.years, c.bodyType ? tb(c.bodyType) : null].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <p className="rounded-full border border-gold/60 px-3 py-1 text-sm text-gold-light">{t("match", { score: m.score })}</p>
                      </div>

                      <p className="mt-5 text-xs font-semibold tracking-[0.15em] text-gold uppercase">{t("whyHeading")}</p>
                      <ul className="mt-2 space-y-1.5 text-cream/85">
                        {(m.reasons.length ? m.reasons : [{ key: "balanced" }]).map((r) => (
                          <li key={r.key} className="flex gap-2">
                            <Check className="mt-1 shrink-0 text-gold" width={16} height={16} aria-hidden="true" />
                            <span>{t(`reasons.${r.key}` as "reasons.balanced", r.key === "body" && r.values ? { ...r.values, body: tb(String(r.values.body) as "suv") } : (r.values ?? {}))}</span>
                          </li>
                        ))}
                      </ul>

                      <Link href={c.href} className="group mt-6 inline-flex items-center gap-2 text-sm text-gold hover:text-gold-light">
                        {t("seeGrades")}
                        <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>

                  <div className="border-t border-line p-5 sm:p-7">
                    <p className="mb-4 text-sm text-mist">{stock.length ? t("inStock", { count: stock.length }) : t("notInStock")}</p>
                    {stock.length > 0 ? (
                      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                        {stock.map((v) => (
                          <VehicleCard key={v.slug} vehicle={v} />
                        ))}
                      </div>
                    ) : (
                      <Link href="/find-a-vehicle" className="btn btn-ghost">
                        <span className="btn-label">{t("findForMe")}</span>
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <p className="mt-8 text-xs text-mist">{t("disclaimer")}</p>
        <button type="button" onClick={restart} className="btn btn-ghost mt-6">
          <span className="btn-label">{t("restart")}</span>
        </button>
      </div>
    );
  }

  // ---------------------------------------------------------------- Questions
  const options = QUESTIONS[key] as readonly string[];
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-4 text-sm text-mist">
        <span>{t("progress", { n: step + 1, total: QUESTION_ORDER.length })}</span>
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className="inline-flex min-h-11 items-center gap-2 hover:text-gold">
            <ArrowLeft />
            {t("back")}
          </button>
        )}
      </div>
      <div className="mb-8 h-1.5 overflow-hidden rounded-full bg-cream/10" aria-hidden="true">
        <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${(step / QUESTION_ORDER.length) * 100}%` }} />
      </div>

      <fieldset>
        <legend className="w-full">
          <h2 ref={headingRef} tabIndex={-1} className="font-display text-3xl leading-tight outline-none sm:text-4xl">{t(`questions.${key}.title`)}</h2>
          <p className="mt-2 text-mist">{t(`questions.${key}.hint`)}</p>
        </legend>
        <div className={`mt-8 grid gap-3 ${options.length > 4 ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
          {options.map((o) => {
            const selected = answers[key] === o;
            return (
              <button
                key={o}
                type="button"
                onClick={() => choose(key, o)}
                aria-pressed={selected}
                className={`flex min-h-16 items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left text-lg transition-colors ${
                  selected ? "border-gold bg-gold/15 text-gold-light" : "border-line bg-panel hover:border-gold/60"
                }`}
              >
                <span>{t(`questions.${key}.options.${o}` as "questions.budget.options.u5")}</span>
                <ArrowRight className="shrink-0 text-mist" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
