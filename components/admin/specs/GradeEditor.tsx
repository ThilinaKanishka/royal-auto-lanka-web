"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveGrade } from "@/app/admin/actions/specs";
import type { Localized } from "@/lib/i18n-content";
import {
  autoVariantName,
  DATA_STATUSES,
  SECTION_LABEL,
  SPEC_FEATURE_SECTIONS,
  STATUS_LABEL,
  VARIANT_FIELDS,
  type DataStatus,
  type DriveType,
  type GradeField,
  type SpecFeatureSection,
  type SpecFuel,
  type SpecTransmission,
} from "@/lib/specs";
import { Notice, Section } from "../ui";
import { IconPlus, IconTrash } from "../icons";

export type EditorVariant = { id: string; name: string; fields: Record<string, string> };
export type EditorFeature = { id: string; key: string; section: SpecFeatureSection; label: Localized };
type Kind = "" | "yes" | "no" | "text";
export type EditorCell = { featureId: string; kind: Kind; text: Localized };

type Props = {
  id: string;
  initial: { name: string; description: Localized; data_status: DataStatus; variants: EditorVariant[]; cells: EditorCell[] };
  features: EditorFeature[];
  featuresHref: string;
};

let nextKey = 1;
const blankFields = () => Object.fromEntries(VARIANT_FIELDS.map((f) => [f.key, ""]));
const SECTIONS_OF_FIELDS: { title: string; keys: string[] }[] = [
  { title: "Engine and drive", keys: ["engine_code", "engine_cc", "fuel_type", "transmission", "drive_type", "power_kw", "torque_nm", "fuel_economy_kmpl", "fuel_economy_mode"] },
  { title: "Size and weight", keys: ["length_mm", "width_mm", "height_mm", "wheelbase_mm", "weight_kg", "seats", "boot_l"] },
];

/** One grade in one form: name, description, variants with their specs, and feature values. */
export default function GradeEditor({ id, initial, features, featuresHref }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(initial.name);
  const [status, setStatus] = useState<DataStatus>(initial.data_status);
  const [desc, setDesc] = useState({ en: initial.description.en, si: initial.description.si ?? "", ta: initial.description.ta ?? "" });
  const [variants, setVariants] = useState(() => initial.variants.map((v) => ({ ...v, key: nextKey++ })));
  const [cells, setCells] = useState<Record<string, EditorCell>>(() => Object.fromEntries(initial.cells.map((c) => [c.featureId, c])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const setField = (key: number, field: string, value: string) => setVariants((vs) => vs.map((v) => (v.key === key ? { ...v, fields: { ...v.fields, [field]: value } } : v)));
  const setVariantName = (key: number, value: string) => setVariants((vs) => vs.map((v) => (v.key === key ? { ...v, name: value } : v)));
  const addVariant = (copyOf?: number) =>
    setVariants((vs) => {
      const src = vs.find((v) => v.key === copyOf);
      return [...vs, { id: "", name: "", fields: src ? { ...src.fields } : blankFields(), key: nextKey++ }];
    });
  const move = (key: number, dir: -1 | 1) =>
    setVariants((vs) => {
      const i = vs.findIndex((v) => v.key === key);
      const j = i + dir;
      if (j < 0 || j >= vs.length) return vs;
      const next = [...vs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const setCell = (featureId: string, kind: Kind) =>
    setCells((c) => ({ ...c, [featureId]: { featureId, kind, text: c[featureId]?.text ?? { en: "" } } }));
  const setCellText = (featureId: string, lang: "en" | "si" | "ta", value: string) =>
    setCells((c) => ({ ...c, [featureId]: { featureId, kind: "text", text: { ...(c[featureId]?.text ?? { en: "" }), [lang]: value } } }));

  const placeholderName = (fields: Record<string, string>) =>
    autoVariantName({
      engineCc: fields.engine_cc ? Number(fields.engine_cc) : null,
      fuelType: (fields.fuel_type || null) as SpecFuel | null,
      transmission: (fields.transmission || null) as SpecTransmission | null,
      driveType: (fields.drive_type || null) as DriveType | null,
    });

  const save = () =>
    start(async () => {
      setMsg(null);
      const res = await saveGrade(id, {
        name,
        description: desc,
        data_status: status,
        variants: variants.map((v) => ({ id: v.id, name: v.name.trim(), fields: v.fields })),
        features: features.map((f) => ({ featureId: f.id, kind: cells[f.id]?.kind ?? "", text: { si: "", ta: "", ...(cells[f.id]?.text ?? { en: "" }) } })),
      });
      setErrors(res.errors ?? {});
      setMsg({ ok: !!res.ok, text: res.message ?? (res.ok ? "Saved." : "Could not save") });
      if (res.ok) router.refresh();
    });

  const err = (k: string) => errors[k];

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <Section title="Grade" description="The grade as the maker sells it (e.g. X, G, Z, Hybrid Z), with one line describing it.">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm text-mist">
              Grade name <span className="text-gold">*</span>
            </span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={`field ${err("name") ? "border-red-400/60" : ""}`} />
            {err("name") && <span className="mt-1.5 block text-sm text-red-300">{err("name")}</span>}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-mist">Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as DataStatus)} className="field">
              {DATA_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset className="mt-4">
          <legend className="mb-1.5 text-sm text-mist">One-line description (shown on the grade card)</legend>
          <div className="grid gap-2 lg:grid-cols-3">
            {(["en", "si", "ta"] as const).map((lang) => (
              <input
                key={lang}
                value={desc[lang]}
                onChange={(e) => setDesc((d) => ({ ...d, [lang]: e.target.value }))}
                maxLength={160}
                lang={lang}
                aria-label={`Description, ${lang === "en" ? "English" : lang === "si" ? "Sinhala" : "Tamil"}`}
                placeholder={lang === "en" ? "e.g. Top grade with LED lamps and leather seats" : lang === "si" ? "සිංහල" : "தமிழ்"}
                className="field"
              />
            ))}
          </div>
        </fieldset>
      </Section>

      <Section
        title="Variants"
        description="The specs of this grade. A grade sold as 2WD and 4WD has two variants, one for each drive (other engines, gearboxes and packages are separate grades). Leave empty what you don’t know: it shows as “–”."
        action={
          <button type="button" onClick={() => addVariant()} className="btn btn-ghost min-h-9 px-3.5 py-1.5 text-xs">
            <IconPlus width={16} height={16} /> Variant
          </button>
        }
      >
        {variants.length === 0 && <p className="text-sm text-mist">No specs yet. Add one variant, or two when the grade was sold as 2WD and 4WD.</p>}
        <ol className="space-y-4">
          {variants.map((v, i) => (
            <li key={v.key} className="rounded-xl border border-line bg-panel p-3 sm:p-4">
              <div className="mb-3 flex flex-wrap items-end gap-2">
                <label className="block min-w-48 flex-1">
                  <span className="mb-1 block text-xs text-mist">Variant {i + 1} name (empty = automatic)</span>
                  <input
                    value={v.name}
                    onChange={(e) => setVariantName(v.key, e.target.value)}
                    placeholder={placeholderName(v.fields)}
                    maxLength={80}
                    className={`field min-h-10 py-2 text-sm ${err(`variants.${i}.name`) ? "border-red-400/60" : ""}`}
                  />
                  {err(`variants.${i}.name`) && <span className="mt-1 block text-xs text-red-300">{err(`variants.${i}.name`)}</span>}
                </label>
                <div className="flex gap-1">
                  <button type="button" onClick={() => move(v.key, -1)} disabled={i === 0} className="btn btn-ghost min-h-10 px-3 py-1.5 text-xs" aria-label={`Move variant ${i + 1} up`}>
                    ↑
                  </button>
                  <button type="button" onClick={() => move(v.key, 1)} disabled={i === variants.length - 1} className="btn btn-ghost min-h-10 px-3 py-1.5 text-xs" aria-label={`Move variant ${i + 1} down`}>
                    ↓
                  </button>
                  <button type="button" onClick={() => addVariant(v.key)} className="btn btn-ghost min-h-10 px-3 py-1.5 text-xs">
                    <span className="btn-label">Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVariants((vs) => vs.filter((x) => x.key !== v.key))}
                    className="btn btn-ghost min-h-10 px-3 py-1.5 text-xs hover:text-red-300"
                    aria-label={`Remove variant ${i + 1}`}
                  >
                    <IconTrash width={16} height={16} />
                  </button>
                </div>
              </div>
              {SECTIONS_OF_FIELDS.map((group) => (
                <div key={group.title} className="mb-3 last:mb-0">
                  <p className="mb-1.5 text-xs font-semibold tracking-[0.15em] text-gold/80 uppercase">{group.title}</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {group.keys.map((k) => {
                      const f = VARIANT_FIELDS.find((x) => x.key === k)!;
                      return <FieldInput key={k} f={f} value={v.fields[k] ?? ""} error={err(`variants.${i}.${k}`)} onChange={(val) => setField(v.key, k, val)} />;
                    })}
                  </div>
                </div>
              ))}
            </li>
          ))}
        </ol>
      </Section>

      <Section
        title="Features"
        description="Standard (✓), not available (✗), or a value such as “Option” or “6”. The feature list is shared by all grades of the generation."
        action={
          <a href={featuresHref} className="btn btn-ghost min-h-9 px-3.5 py-1.5 text-xs">
            <span className="btn-label">Edit the feature list</span>
          </a>
        }
      >
        {features.length === 0 ? (
          <p className="text-sm text-mist">This generation has no features yet. Add them on the generation page first.</p>
        ) : (
          <div className="space-y-5">
            {SPEC_FEATURE_SECTIONS.map((section) => {
              const list = features.filter((f) => f.section === section);
              if (!list.length) return null;
              return (
                <div key={section}>
                  <p className="mb-2 text-xs font-semibold tracking-[0.15em] text-gold/80 uppercase">{SECTION_LABEL[section]}</p>
                  <ul className="divide-y divide-line rounded-xl border border-line">
                    {list.map((f) => {
                      const c = cells[f.id];
                      const kind: Kind = c?.kind ?? "";
                      return (
                        <li key={f.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                          <span className="min-w-40 flex-1 text-sm">{f.label.en}</span>
                          <div role="radiogroup" aria-label={f.label.en} className="inline-flex overflow-hidden rounded-lg border border-line text-xs">
                            {(
                              [
                                ["", "–"],
                                ["yes", "✓"],
                                ["no", "✗"],
                                ["text", "Value"],
                              ] as const
                            ).map(([k, label]) => (
                              <button
                                key={k}
                                type="button"
                                role="radio"
                                aria-checked={kind === k}
                                onClick={() => setCell(f.id, k)}
                                className={`min-h-9 px-3 ${kind === k ? "bg-gold text-ink" : "text-cream/70 hover:text-cream"}`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                          {kind === "text" && (
                            <div className="grid w-full gap-1.5 sm:grid-cols-3">
                              {(["en", "si", "ta"] as const).map((lang) => (
                                <input
                                  key={lang}
                                  value={c?.text[lang] ?? ""}
                                  onChange={(e) => setCellText(f.id, lang, e.target.value)}
                                  maxLength={200}
                                  lang={lang}
                                  aria-label={`${f.label.en}, ${lang === "en" ? "English" : lang === "si" ? "Sinhala" : "Tamil"}`}
                                  placeholder={lang === "en" ? "e.g. Option" : lang}
                                  className="field min-h-9 py-1.5 text-sm"
                                />
                              ))}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </Section>

      <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-ink/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <button type="submit" disabled={pending} className="btn btn-gold">
          <span className="btn-label">{pending ? "Saving…" : "Save grade"}</span>
        </button>
        {msg && (
          <div className="min-w-0 flex-1">
            <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>
          </div>
        )}
      </div>
    </form>
  );
}

function FieldInput({ f, value, error, onChange }: { f: GradeField; value: string; error?: string; onChange: (v: string) => void }) {
  const cls = `field min-h-10 px-2.5 py-2 text-sm ${error ? "border-red-400/60" : ""}`;
  return (
    <label className="block min-w-0">
      <span className="mb-1 block truncate text-xs text-mist" title={f.label}>
        {f.label}
      </span>
      {f.type === "select" ? (
        <select value={value} onChange={(e) => onChange(e.target.value)} className={cls} aria-invalid={!!error || undefined}>
          <option value="">–</option>
          {f.options!.map((o) => (
            <option key={o} value={o}>
              {f.optionLabels?.[o] ?? o}
            </option>
          ))}
        </select>
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} inputMode={f.type === "text" ? undefined : "decimal"} className={cls} aria-invalid={!!error || undefined} />
      )}
      {error && <span className="mt-1 block text-xs text-red-300">{error}</span>}
    </label>
  );
}
