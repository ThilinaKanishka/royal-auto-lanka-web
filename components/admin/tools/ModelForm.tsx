"use client";

import { useActionState, useState } from "react";
import { saveModel } from "@/app/admin/actions/tools";
import type { FormState } from "@/lib/admin/forms";
import type { Localized } from "@/lib/i18n-content";
import { FUELS, slugify } from "@/lib/vehicles";
import LocalizedField from "../LocalizedField";
import ImageField from "../ImageField";
import { Field, Notice, SaveBar, Section, Toggle } from "../ui";
import { useAdminForm } from "../useFormErrors";

export type ModelFormValues = {
  id: string | null;
  folder: string;
  brand_id: string;
  name: string;
  slug: string;
  image: string | null;
  published: boolean;
  price_min: number | null;
  price_max: number | null;
  engine: Localized;
  fuel: string | null;
  fuel_economy_kmpl: number | null;
  length_mm: number | null;
  width_mm: number | null;
  height_mm: number | null;
  boot_litres: number | null;
  seats: number | null;
  safety: Localized;
  pros: Localized;
  cons: Localized;
};

const FUEL_LABELS: Record<string, string> = { petrol: "Petrol", diesel: "Diesel", hybrid: "Hybrid", electric: "Electric" };

export default function ModelForm({ initial, brands }: { initial: ModelFormValues; brands: { id: string; name: string }[] }) {
  const [state, formAction, saving] = useActionState<FormState, FormData>(saveModel.bind(null, initial.id), {});
  const [busy, setBusy] = useState(false);
  const { errors: err, formProps } = useAdminForm(state, formAction, busy);
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const shownSlug = slugTouched ? slug : slugify(name);
  const n = (v: number | null) => (v === null ? "" : String(v));

  const num = (name: keyof ModelFormValues, label: string, hint?: string) => (
    <Field label={label} error={err[name]} hint={hint}>
      <input name={name} inputMode="decimal" defaultValue={n(initial[name] as number | null)} className="field" aria-invalid={!!err[name] || undefined} />
    </Field>
  );

  return (
    <form {...formProps} className="space-y-6">
      {state.message && <Notice tone="error">{state.message}</Notice>}

      <Section title="Model">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand" required error={err.brand_id}>
            <select name="brand_id" defaultValue={initial.brand_id} className="field">
              <option value="">Choose…</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Model name" required error={err.name} hint="e.g. Vezel, Yaris Cross, C-HR">
            <input name="name" value={name} onChange={(e) => setName(e.target.value)} className="field" aria-invalid={!!err.name || undefined} />
          </Field>
          <Field label="URL name" error={err.slug} hint="Used in links like ?models=vezel,yaris-cross">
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
          <div className="flex items-end pb-1">
            <Toggle name="published" label="Visible on website" defaultChecked={initial.published} />
          </div>
        </div>
        <div className="mt-4">
          <ImageField name="image" label="Photo" folder={initial.folder} defaultValue={initial.image} aspect="aspect-[16/10]" onBusyChange={setBusy} />
        </div>
      </Section>

      <Section title="Specs for Vehicle Comparisons" description="Optional. Leave empty what you don’t know: it shows as “–”.">
        <div className="grid gap-4 sm:grid-cols-2">
          {num("price_min", "Lowest price in Sri Lanka (LKR)")}
          {num("price_max", "Highest price in Sri Lanka (LKR)")}
          <Field label="Fuel">
            <select name="fuel" defaultValue={initial.fuel ?? ""} className="field">
              <option value="">–</option>
              {FUELS.map((f) => (
                <option key={f} value={f}>{FUEL_LABELS[f]}</option>
              ))}
            </select>
          </Field>
          {num("fuel_economy_kmpl", "Fuel economy (km per litre)", "e.g. 25.0")}
          {num("length_mm", "Length (mm)")}
          {num("width_mm", "Width (mm)")}
          {num("height_mm", "Height (mm)")}
          {num("boot_litres", "Boot space (litres)")}
          {num("seats", "Seats")}
        </div>
        <div className="mt-5 space-y-5">
          <LocalizedField name="engine" label="Engine" defaultValue={initial.engine} placeholder="e.g. 1.5L petrol hybrid (e:HEV)" maxLength={200} />
          <LocalizedField name="safety" label="Safety features (one per line)" multiline rows={4} defaultValue={initial.safety} />
          <LocalizedField name="pros" label="Pros (one per line)" multiline rows={4} defaultValue={initial.pros} />
          <LocalizedField name="cons" label="Cons (one per line)" multiline rows={4} defaultValue={initial.cons} />
        </div>
      </Section>

      <SaveBar cancelHref="/admin/tools/models" saving={saving} busy={busy} label={initial.id ? "Save model" : "Add model"} />
    </form>
  );
}
