"use client";

import { useActionState, useState } from "react";
import { saveGeneration, saveGrade, saveModel } from "@/app/admin/actions/specs";
import type { FormState } from "@/lib/admin/forms";
import { slugify } from "@/lib/vehicles";
import { BODY_LABEL, BODY_TYPES, GRADE_FIELDS, STATUS_LABEL, DATA_STATUSES, type DataStatus, type GradeField } from "@/lib/specs";
import type { Localized } from "@/lib/i18n-content";
import { Field, Notice, SaveBar, Section } from "../ui";
import { IconPlus, IconTrash } from "../icons";
import { useAdminForm } from "../useFormErrors";

function StatusSelect({ value, error }: { value: DataStatus; error?: string }) {
  return (
    <Field label="Status" error={error} hint="Only Published data shows on the website">
      <select name="data_status" defaultValue={value} className="field">
        {DATA_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
    </Field>
  );
}

// ---------------------------------------------------------------------------

export type ModelValues = { id: string | null; brand_id: string; name: string; slug: string; data_status: DataStatus };

export function ModelForm({ initial, brands, brandSlugs }: { initial: ModelValues; brands: { id: string; name: string }[]; brandSlugs: Record<string, string> }) {
  const [state, formAction, saving] = useActionState<FormState, FormData>(saveModel.bind(null, initial.id), {});
  const { errors: err, formProps } = useAdminForm(state, formAction);
  const [brandId, setBrandId] = useState(initial.brand_id);
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const shownSlug = slugTouched ? slug : slugify(`${brandSlugs[brandId] ?? ""} ${name}`);

  return (
    <form {...formProps} className="space-y-6">
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <Section title="Model">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand" required error={err.brand_id}>
            <select name="brand_id" value={brandId} onChange={(e) => setBrandId(e.target.value)} className="field">
              <option value="">Choose…</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Model name" required error={err.name} hint="e.g. Sunny, Corolla, Vezel">
            <input name="name" value={name} onChange={(e) => setName(e.target.value)} className="field" aria-invalid={!!err.name || undefined} />
          </Field>
          <Field label="URL name" error={err.slug} hint="Brand + model, e.g. nissan-sunny">
            <input
              name="slug"
              value={shownSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              className="field"
              autoCapitalize="none"
              spellCheck={false}
            />
          </Field>
          <StatusSelect value={initial.data_status} error={err.data_status} />
        </div>
      </Section>
      <SaveBar cancelHref={initial.id ? `/admin/tools/models/${initial.id}` : "/admin/tools/models"} saving={saving} label={initial.id ? "Save model" : "Add model"} />
    </form>
  );
}

// ---------------------------------------------------------------------------

export type GenerationValues = {
  id: string | null;
  model_id: string;
  model_slug: string;
  code: string;
  slug: string;
  chassis_codes: string[];
  local_name: string | null;
  production_start: number | null;
  production_end: number | null;
  body_type: string | null;
  price_min_lkr: number | null;
  price_max_lkr: number | null;
  price_updated_on: string | null;
  pros: Localized[];
  cons: Localized[];
  data_status: DataStatus;
};

type ListRow = { id: number; en: string; si: string; ta: string };
let nextRow = 1;
const toRows = (list: Localized[]): ListRow[] => list.map((x) => ({ id: nextRow++, en: x.en, si: x.si ?? "", ta: x.ta ?? "" }));

/** Pros or cons: one row per point, in English (needed), Sinhala and Tamil. */
function LocalizedListEditor({ name, legend, title, addLabel, initial, error }: { name: string; legend: string; title: string; addLabel: string; initial: Localized[]; error?: string }) {
  const [rows, setRows] = useState(() => toRows(initial));
  const set = (id: number, lang: "en" | "si" | "ta", value: string) => setRows((r) => r.map((x) => (x.id === id ? { ...x, [lang]: value } : x)));
  const value = JSON.stringify(rows.map(({ en, si, ta }) => ({ en, si, ta })));
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm text-mist">{legend}</legend>
      <input type="hidden" name={name} value={value} />
      {rows.length === 0 && <p className="mb-2 text-sm text-mist">None yet.</p>}
      <ol className="space-y-3">
        {rows.map((row, i) => (
          <li key={row.id} className="rounded-xl border border-line bg-panel p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs text-mist">
                {title} {i + 1}
              </span>
              <button
                type="button"
                onClick={() => setRows((r) => r.filter((x) => x.id !== row.id))}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-mist hover:text-red-300"
                aria-label={`Remove ${title.toLowerCase()} ${i + 1}`}
              >
                <IconTrash width={16} height={16} /> Remove
              </button>
            </div>
            <div className="grid gap-2 md:grid-cols-3">
              {(["en", "si", "ta"] as const).map((lang) => (
                <input
                  key={lang}
                  value={row[lang]}
                  onChange={(e) => set(row.id, lang, e.target.value)}
                  maxLength={200}
                  placeholder={lang === "en" ? "English (needed)" : lang === "si" ? "සිංහල" : "தமிழ்"}
                  aria-label={`${title} ${i + 1}, ${lang === "en" ? "English" : lang === "si" ? "Sinhala" : "Tamil"}`}
                  lang={lang}
                  className={`field min-h-10 py-2 text-sm ${lang === "en" && !row.en && (row.si || row.ta) ? "border-red-400/60" : ""}`}
                />
              ))}
            </div>
          </li>
        ))}
      </ol>
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
      {rows.length < 20 && (
        <button type="button" onClick={() => setRows((r) => [...r, { id: nextRow++, en: "", si: "", ta: "" }])} className="btn btn-ghost mt-3 min-h-10 px-4 py-2 text-sm">
          <IconPlus width={16} height={16} />
          <span className="btn-label">{addLabel}</span>
        </button>
      )}
    </fieldset>
  );
}

export function GenerationForm({ initial, cancelHref }: { initial: GenerationValues; cancelHref: string }) {
  const [state, formAction, saving] = useActionState<FormState, FormData>(saveGeneration.bind(null, initial.id, initial.model_id), {});
  const { errors: err, formProps } = useAdminForm(state, formAction);
  const [code, setCode] = useState(initial.code);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const shownSlug = slugTouched ? slug : slugify(`${initial.model_slug} ${code}`);
  const n = (v: number | null) => (v === null ? "" : String(v));
  const money = (v: number | null) => (v === null ? "" : new Intl.NumberFormat("en-US").format(v));
  const listError = (e: Record<string, string>, key: string) => Object.entries(e).find(([k]) => k === key || k.startsWith(`${key}.`))?.[1];

  return (
    <form {...formProps} className="space-y-6">
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <Section title="Generation" description="One body generation of the model, e.g. Sunny B15. Grades belong to a generation.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Generation code" required error={err.code} hint="e.g. B15, E120, GP5">
            <input name="code" value={code} onChange={(e) => setCode(e.target.value)} className="field" aria-invalid={!!err.code || undefined} />
          </Field>
          <Field label="URL name" error={err.slug} hint="e.g. nissan-sunny-b15">
            <input
              name="slug"
              value={shownSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              className="field"
              autoCapitalize="none"
              spellCheck={false}
            />
          </Field>
          <Field label="Chassis codes" error={err.chassis_codes} hint="Separate with commas, e.g. FB15, QB15, JB15">
            <input name="chassis_codes" defaultValue={initial.chassis_codes.join(", ")} className="field font-mono uppercase" autoCapitalize="characters" spellCheck={false} />
          </Field>
          <Field label="Name in Sri Lanka (if different)" error={err.local_name} hint="e.g. FB15 for the Sunny B15">
            <input name="local_name" defaultValue={initial.local_name ?? ""} className="field" />
          </Field>
          <Field label="Production start year" error={err.production_start}>
            <input name="production_start" inputMode="numeric" defaultValue={n(initial.production_start)} className="field" />
          </Field>
          <Field label="Production end year" error={err.production_end} hint="Empty = still made">
            <input name="production_end" inputMode="numeric" defaultValue={n(initial.production_end)} className="field" />
          </Field>
          <Field label="Body type" error={err.body_type}>
            <select name="body_type" defaultValue={initial.body_type ?? ""} className="field">
              <option value="">–</option>
              {BODY_TYPES.map((b) => (
                <option key={b} value={b}>
                  {BODY_LABEL[b]}
                </option>
              ))}
            </select>
          </Field>
          <StatusSelect value={initial.data_status} error={err.data_status} />
        </div>
      </Section>
      <Section title="Price in Sri Lanka" description="The usual price range for this generation, in rupees. Leave empty if you don’t know it.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="From (LKR)" error={err.price_min_lkr} hint="e.g. 4,500,000">
            <input name="price_min_lkr" inputMode="numeric" defaultValue={money(initial.price_min_lkr)} className="field" aria-invalid={!!err.price_min_lkr || undefined} />
          </Field>
          <Field label="To (LKR)" error={err.price_max_lkr} hint="e.g. 5,800,000">
            <input name="price_max_lkr" inputMode="numeric" defaultValue={money(initial.price_max_lkr)} className="field" aria-invalid={!!err.price_max_lkr || undefined} />
          </Field>
          <Field label="Last updated" error={err.price_updated_on} hint="Set to today when you change the price">
            <input name="price_updated_on" type="date" defaultValue={initial.price_updated_on ?? ""} className="field" aria-invalid={!!err.price_updated_on || undefined} />
          </Field>
        </div>
      </Section>
      <Section title="Pros and cons" description="Short points shown in Vehicle Comparisons. English is needed; empty Sinhala or Tamil shows the English.">
        <div className="space-y-8">
          <LocalizedListEditor name="pros" legend="Pros" title="Pro" addLabel="Add a pro" initial={initial.pros} error={listError(err, "pros")} />
          <LocalizedListEditor name="cons" legend="Cons" title="Con" addLabel="Add a con" initial={initial.cons} error={listError(err, "cons")} />
        </div>
      </Section>
      <SaveBar cancelHref={cancelHref} saving={saving} label={initial.id ? "Save generation" : "Add generation"} />
    </form>
  );
}

// ---------------------------------------------------------------------------

export function GradeFieldInput({ f, defaultValue, error, compact }: { f: GradeField; defaultValue: string; error?: string; compact?: boolean }) {
  const cls = `field ${compact ? "min-h-9 px-2 py-1.5 text-sm" : ""} ${error ? "border-red-400/60" : ""}`;
  if (f.type === "select")
    return (
      <select name={f.key} defaultValue={defaultValue} className={cls} aria-invalid={!!error || undefined}>
        <option value="">–</option>
        {f.options!.map((o) => (
          <option key={o} value={o}>
            {f.optionLabels?.[o] ?? o}
          </option>
        ))}
      </select>
    );
  return <input name={f.key} defaultValue={defaultValue} inputMode={f.type === "text" ? undefined : "decimal"} className={cls} aria-invalid={!!error || undefined} />;
}

export type GradeValues = { id: string; name: string; data_status: DataStatus; fields: Record<string, string> };

export function GradeForm({ initial, cancelHref }: { initial: GradeValues; cancelHref: string }) {
  const [state, formAction, saving] = useActionState<FormState, FormData>(saveGrade.bind(null, initial.id), {});
  const { errors: err, formProps } = useAdminForm(state, formAction);
  return (
    <form {...formProps} className="space-y-6">
      {state.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}
      <Section title="Grade" description="Leave empty what you don’t know: it shows as “–” on the website.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Grade name" required error={err.name} hint="e.g. 1.5 EX Saloon">
            <input name="name" defaultValue={initial.name} className="field" aria-invalid={!!err.name || undefined} />
          </Field>
          <StatusSelect value={initial.data_status} />
          {GRADE_FIELDS.map((f) => (
            <Field key={f.key} label={f.label} error={err[f.key]}>
              <GradeFieldInput f={f} defaultValue={initial.fields[f.key] ?? ""} error={err[f.key]} />
            </Field>
          ))}
        </div>
      </Section>
      <SaveBar cancelHref={cancelHref} saving={saving} label="Save grade" />
    </form>
  );
}
