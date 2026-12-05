"use client";

import { useState } from "react";
import type { Localized } from "@/lib/i18n-content";
import LangTabs, { LANGS, type LangCode } from "./LangTabs";
import RichTextEditor from "./RichTextEditor";

/**
 * Rich text in three languages (EN / සිං / தமிழ் tabs). All three editors stay
 * mounted so switching tabs never loses text. Submitted as hidden inputs
 * `${name}.en`, `${name}.si`, `${name}.ta` containing HTML.
 */
export default function LocalizedRichText({
  name,
  label,
  defaultValue,
  folder,
  required,
  error,
  hint,
}: {
  name: string;
  label: string;
  defaultValue?: Partial<Localized>;
  folder: string;
  required?: boolean;
  error?: string;
  hint?: string;
}) {
  const [lang, setLang] = useState<LangCode>("en");
  const [values, setValues] = useState<Localized>({ en: defaultValue?.en ?? "", si: defaultValue?.si ?? "", ta: defaultValue?.ta ?? "" });

  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-3">
        <span className="text-sm text-mist">
          {label}
          {required && <span className="text-gold"> *</span>}
        </span>
        <LangTabs label={label} value={lang} onChange={setLang} filled={{ en: !!values.en, si: !!values.si, ta: !!values.ta }} />
      </div>

      {LANGS.map((l) => (
        <div key={l.code} hidden={lang !== l.code}>
          <input type="hidden" name={`${name}.${l.code}`} value={values[l.code] ?? ""} />
          <RichTextEditor
            lang={l.code}
            folder={folder}
            value={values[l.code] ?? ""}
            onChange={(html) => setValues((v) => ({ ...v, [l.code]: html }))}
            invalid={Boolean(error && l.code === "en")}
            placeholder={l.code === "en" ? "Start writing…" : "Empty = the English text is shown. Start writing to translate…"}
          />
        </div>
      ))}

      {error ? <p className="mt-1.5 text-sm text-red-300">{error}</p> : hint ? <p className="mt-1.5 text-xs text-mist">{hint}</p> : null}
    </div>
  );
}
