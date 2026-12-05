"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { lookupChassis, type ChassisResult } from "@/app/actions/tools";
import { whatsappLink } from "@/config/site";
import type { AppLocale } from "@/i18n/routing";
import { formatMonth } from "@/lib/format";
import { Info, Search, WhatsApp } from "@/components/ui/icons";

export default function YearChecker() {
  const t = useTranslations("tools.year");
  const locale = useLocale() as AppLocale;
  const [value, setValue] = useState("");
  const [result, setResult] = useState<ChassisResult | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    startTransition(async () => setResult(await lookupChassis(value)));
  }

  const chassis = result && "code" in result ? `${result.code}-${result.serial}` : value.trim();

  return (
    <div className="max-w-3xl">
      <form onSubmit={submit} className="rounded-2xl border border-line bg-panel p-5 sm:p-7">
        <label htmlFor="chassis" className="mb-2 block text-sm text-cream/85">{t("label")}</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="chassis"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="KSP210-0012345"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={40}
            className="field min-h-13 flex-1 font-mono text-base tracking-wider uppercase"
          />
          <button type="submit" disabled={pending || !value.trim()} className="btn btn-gold min-h-13 disabled:opacity-60">
            <Search />
            <span className="btn-label">{pending ? t("checking") : t("check")}</span>
          </button>
        </div>
        <p className="mt-3 text-xs text-mist">{t("hint")}</p>
      </form>

      <div aria-live="polite">
        {result && (
          <div className="mt-6 rounded-2xl border border-line bg-panel p-5 sm:p-7">
            {result.status === "match" ? (
              <>
                <p className="eyebrow mb-3">{t("found")}</p>
                <p className="font-display text-3xl text-gold-light sm:text-4xl">
                  {result.month ? formatMonth(`${result.year}-${String(result.month).padStart(2, "0")}`, locale) : result.year}
                </p>
                <dl className="mt-6 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-mist">{t("model")}</dt>
                    <dd className="mt-1 text-cream">{result.model}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-mist">{t("grade")}</dt>
                    <dd className="mt-1 text-cream">{result.grade || t("gradeUnknown")}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-mist">{t("chassis")}</dt>
                    <dd className="mt-1 font-mono text-cream">{result.code}-{result.serial}</dd>
                  </div>
                </dl>
              </>
            ) : result.status === "invalid" ? (
              <p className="text-cream/85">{t("invalid")}</p>
            ) : (
              <>
                <p className="font-display text-2xl text-cream">{t("noMatchTitle")}</p>
                <p className="mt-3 text-cream/80">
                  {result.status === "nomatch" && result.codeKnown ? t("serialUnknown", { code: result.code }) : result.status === "nomatch" ? t("codeUnknown", { code: result.code }) : t("error")}
                </p>
                <a href={whatsappLink(t("wa", { chassis }))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-6">
                  <WhatsApp width={20} height={20} />
                  <span className="btn-label">{t("askWhatsApp")}</span>
                </a>
              </>
            )}
          </div>
        )}
      </div>

      <p className="mt-6 flex gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm text-cream/80">
        <Info className="mt-0.5 shrink-0 text-gold" />
        {t("disclaimer")}
      </p>
    </div>
  );
}
