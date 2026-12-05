"use client";

export const LANGS = [
  { code: "en", tab: "EN", name: "English" },
  { code: "si", tab: "සිං", name: "Sinhala" },
  { code: "ta", tab: "தமிழ்", name: "Tamil" },
] as const;

export type LangCode = (typeof LANGS)[number]["code"];

/** EN / සිං / தமிழ் switch. A green dot marks languages that already have text. */
export default function LangTabs({
  value,
  onChange,
  filled,
  label,
}: {
  value: LangCode;
  onChange: (lang: LangCode) => void;
  filled?: Partial<Record<LangCode, boolean>>;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={`${label} language`} className="flex shrink-0 rounded-full border border-line p-0.5 text-xs">
      {LANGS.map((l) => {
        const has = Boolean(filled?.[l.code]);
        return (
          <button
            key={l.code}
            type="button"
            role="tab"
            aria-selected={value === l.code}
            aria-label={filled ? `${l.name}${has ? "" : " (empty)"}` : l.name}
            onClick={() => onChange(l.code)}
            className={`relative rounded-full px-3 py-1 transition-colors ${value === l.code ? "bg-gold text-ink" : "text-cream/70 hover:text-cream"}`}
          >
            {l.tab}
            {has && value !== l.code && <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />}
          </button>
        );
      })}
    </div>
  );
}
