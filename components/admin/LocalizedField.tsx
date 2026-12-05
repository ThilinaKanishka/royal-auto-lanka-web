"use client";

import { useId, useState } from "react";
import type { Localized } from "@/lib/i18n-content";
import LangTabs, { LANGS, type LangCode } from "./LangTabs";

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
  /** Called with the English text while typing (e.g. to fill a URL name) */
  onEnglishChange?: (value: string) => void;
};

/**
 * A text field in three languages with EN / සිං / தமிழ் tabs. Only English is
 * required; an empty Sinhala or Tamil text falls back to English on the website.
 */
export default function LocalizedField({ name, label, defaultValue, multiline, rows = 5, required, error, hint, maxLength, placeholder, onEnglishChange }: Props) {
  const id = useId();
  const [lang, setLang] = useState<LangCode>("en");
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
        <LangTabs
          label={label}
          value={lang}
          onChange={setLang}
          filled={{ en: !!values.en.trim(), si: !!values.si?.trim(), ta: !!values.ta?.trim() }}
        />
      </div>

      {LANGS.map((l) => {
        const common = {
          id: `${id}-${l.code}`,
          name: `${name}.${l.code}`,
          lang: l.code,
          value: values[l.code] ?? "",
          onChange: (e: { target: { value: string } }) => {
            setValues((v) => ({ ...v, [l.code]: e.target.value }));
            if (l.code === "en") onEnglishChange?.(e.target.value);
          },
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
