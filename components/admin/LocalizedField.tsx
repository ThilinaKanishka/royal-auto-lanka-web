"use client";

import { useId, useState } from "react";
import type { Localized } from "@/lib/i18n-content";

const LANGS = [
  { code: "en", tab: "EN", name: "English" },
  { code: "si", tab: "සිං", name: "Sinhala" },
  { code: "ta", tab: "தமிழ்", name: "Tamil" },
] as const;

type Props = {
  /** Inputs are submitted as `${name}.en`, `${name}.si`, `${name}.ta` */
  name: string;
  label: string;
  defaultValue?: Partial<Localized>;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  error?: string;
  hint?: string;
  maxLength?: number;
  placeholder?: string;
};

/**
 * A text field in three languages with EN / සිං / தமிழ் tabs. Only English is
 * required; an empty Sinhala or Tamil text falls back to English on the website.
 */
export default function LocalizedField({ name, label, defaultValue, multiline, rows = 5, required, error, hint, maxLength, placeholder }: Props) {
  const id = useId();
  const [lang, setLang] = useState<(typeof LANGS)[number]["code"]>("en");
  const [values, setValues] = useState<Localized>({
    en: defaultValue?.en ?? "",
    si: defaultValue?.si ?? "",
    ta: defaultValue?.ta ?? "",
  });

  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-3">
        <label htmlFor={`${id}-${lang}`} className="text-sm text-mist">
          {label}
          {required && <span className="text-gold"> *</span>}
        </label>
        <div role="tablist" aria-label={`${label} language`} className="flex rounded-full border border-line p-0.5 text-xs">
          {LANGS.map((l) => {
            const filled = Boolean(values[l.code]?.trim());
            return (
              <button
                key={l.code}
                type="button"
                role="tab"
                aria-selected={lang === l.code}
                aria-label={`${l.name}${filled ? "" : " (empty)"}`}
                onClick={() => setLang(l.code)}
                className={`relative rounded-full px-3 py-1 transition-colors ${lang === l.code ? "bg-gold text-ink" : "text-cream/70 hover:text-cream"}`}
              >
                {l.tab}
                {filled && lang !== l.code && <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />}
              </button>
            );
          })}
        </div>
      </div>

      {LANGS.map((l) => {
        const common = {
          id: `${id}-${l.code}`,
          name: `${name}.${l.code}`,
          lang: l.code,
          value: values[l.code] ?? "",
          onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [l.code]: e.target.value })),
          hidden: lang !== l.code,
          maxLength,
          required: required && l.code === "en",
          placeholder: l.code === "en" ? placeholder : values.en ? `Empty = English: “${values.en.slice(0, 60)}”` : placeholder,
          "aria-invalid": Boolean(error && l.code === "en") || undefined,
          className: `field ${error && l.code === "en" ? "border-red-400/70" : ""}`,
        };
        return multiline ? <textarea key={l.code} rows={rows} {...common} className={`${common.className} min-h-28 leading-relaxed`} /> : <input key={l.code} {...common} />;
      })}

      {error ? <p className="mt-1.5 text-sm text-red-300">{error}</p> : hint ? <p className="mt-1.5 text-xs text-mist">{hint}</p> : null}
    </div>
  );
}
