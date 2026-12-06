"use client";

import { useActionState, useMemo, useState, useTransition, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { saveVehicle, type FormState } from "@/app/admin/actions/vehicles";
import { siteConfig } from "@/config/site";
import { FUELS, TRANSMISSIONS, formatNumber, slugify } from "@/lib/vehicles";
import type { Localized } from "@/lib/i18n-content";
import LocalizedField from "./LocalizedField";
import PhotoManager from "./PhotoManager";

export type VehicleFormValues = {
  id: string | null;
  slug: string;
  brand: string;
  model: string;
  manufacture_year: number | "";
  registration_year: number | null;
  mileage_km: number | "";
  engine_cc: number | null;
  fuel_economy_kmpl: number | null;
  fuel: string;
  transmission: string;
  colour: Localized;
  owners: number;
  price: number | "";
  negotiable: boolean;
  sold: boolean;
  featured: boolean;
  published: boolean;
  added_date: string;
  images: string[];
  description: Localized;
  condition_notes: Localized;
};

const BRANDS = [
  ...new Set([
    ...siteConfig.brands,
    "Toyota", "Honda", "Nissan", "Suzuki", "Mazda", "Mitsubishi", "Subaru", "Daihatsu", "Lexus", "Isuzu",
    "BMW", "Mercedes-Benz", "Audi", "Volkswagen", "Land Rover", "Kia", "Hyundai", "Micro", "Perodua", "Tata",
  ]),
].sort();

const FUEL_LABELS: Record<string, string> = { petrol: "Petrol", diesel: "Diesel", hybrid: "Hybrid", electric: "Electric" };
const TRANSMISSION_LABELS: Record<string, string> = { automatic: "Automatic", manual: "Manual" };

export default function VehicleForm({ initial, folder }: { initial: VehicleFormValues; folder: string }) {
  const isNew = initial.id === null;
  const [state, formAction, saving] = useActionState<FormState, FormData>(saveVehicle.bind(null, initial.id), {});
  const [, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);

  const [brand, setBrand] = useState(initial.brand);
  const [model, setModel] = useState(initial.model);
  const [year, setYear] = useState(String(initial.manufacture_year));
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [price, setPrice] = useState(String(initial.price));
  const [fuel, setFuel] = useState(initial.fuel);

  const autoSlug = useMemo(() => slugify(`${brand} ${model} ${year}`), [brand, model, year]);
  const shownSlug = slugTouched ? slug : autoSlug;
  // Hide a field's error as soon as it is edited (errors belong to the last submit)
  const [edited, setEdited] = useState<{ for: FormState; names: Set<string> }>({ for: state, names: new Set() });
  const editedNames = edited.for === state ? edited.names : new Set<string>();
  const err = Object.fromEntries(Object.entries(state.errors ?? {}).filter(([k]) => !editedNames.has(k)));
  const markEdited = (name: string) => {
    if (!state.errors?.[name] || editedNames.has(name)) return;
    setEdited({ for: state, names: new Set(editedNames).add(name) });
  };
  const priceNumber = Number(price.replace(/[,\s]/g, ""));

  // Submit without React's automatic form reset, so nothing typed is lost when
  // the server finds a mistake.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (uploading) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <form
      onSubmit={onSubmit}
      onInput={(e) => markEdited((e.target as unknown as HTMLInputElement).name ?? "")}
      onChange={(e) => markEdited((e.target as unknown as HTMLInputElement).name ?? "")}
      noValidate
      className="space-y-6"
    >
      {state.message && (
        <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {state.message}
        </p>
      )}

      <Section title="Photos">
        <PhotoManager name="images" folder={folder} defaultValue={initial.images} error={err.images} onBusyChange={setUploading} />
      </Section>

      <Section title="Vehicle">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand" required error={err.brand}>
            <input name="brand" list="brand-list" value={brand} onChange={(e) => setBrand(e.target.value)} className="field" autoComplete="off" aria-invalid={!!err.brand || undefined} />
            <datalist id="brand-list">
              {BRANDS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </Field>
          <Field label="Model and grade" required error={err.model} hint="e.g. Vezel Z Hybrid">
            <input name="model" value={model} onChange={(e) => setModel(e.target.value)} className="field" aria-invalid={!!err.model || undefined} />
          </Field>
          <Field label="Year of manufacture" required error={err.manufacture_year}>
            <input name="manufacture_year" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} className="field" aria-invalid={!!err.manufacture_year || undefined} />
          </Field>
          <Field label="Year of registration" error={err.registration_year} hint="Leave empty if not registered yet">
            <input name="registration_year" inputMode="numeric" defaultValue={initial.registration_year ?? ""} className="field" />
          </Field>
          <Field label="Mileage (km)" required error={err.mileage_km}>
            <input name="mileage_km" inputMode="numeric" defaultValue={initial.mileage_km} className="field" aria-invalid={!!err.mileage_km || undefined} />
          </Field>
          <Field label="Number of owners" required error={err.owners}>
            <input name="owners" inputMode="numeric" defaultValue={initial.owners} className="field" />
          </Field>
          <Field label="Fuel" required error={err.fuel}>
            <select name="fuel" value={fuel} onChange={(e) => setFuel(e.target.value)} className="field">
              {FUELS.map((f) => (
                <option key={f} value={f}>{FUEL_LABELS[f]}</option>
              ))}
            </select>
          </Field>
          <Field label="Transmission" required error={err.transmission}>
            <select name="transmission" defaultValue={initial.transmission} className="field">
              {TRANSMISSIONS.map((t) => (
                <option key={t} value={t}>{TRANSMISSION_LABELS[t]}</option>
              ))}
            </select>
          </Field>
          <Field label="Engine capacity (cc)" required={fuel !== "electric"} error={err.engine_cc} hint={fuel === "electric" ? "Not needed for electric vehicles" : undefined}>
            <input name="engine_cc" inputMode="numeric" defaultValue={initial.engine_cc ?? ""} className="field" aria-invalid={!!err.engine_cc || undefined} />
          </Field>
          <Field label="Fuel economy (km per litre)" error={err.fuel_economy_kmpl} hint="Optional. Used by the fuel cost calculator">
            <input name="fuel_economy_kmpl" inputMode="decimal" defaultValue={initial.fuel_economy_kmpl ?? ""} placeholder="e.g. 18.5" className="field" aria-invalid={!!err.fuel_economy_kmpl || undefined} />
          </Field>
          <Field label="Arrival date" required error={err.added_date} hint="Newest arrivals are shown first">
            <input name="added_date" type="date" defaultValue={initial.added_date} className="field" />
          </Field>
        </div>
        <div className="mt-4">
          <LocalizedField name="colour" label="Colour" required defaultValue={initial.colour} error={err["colour.en"]} placeholder="e.g. Pearl White" />
        </div>
      </Section>

      <Section title="Price">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price (LKR)" required error={err.price} hint={priceNumber > 0 ? `Shown as Rs. ${formatNumber(priceNumber)}` : undefined}>
            <input name="price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} className="field" aria-invalid={!!err.price || undefined} />
          </Field>
          <div className="flex items-end pb-1">
            <Toggle name="negotiable" label="Price is negotiable" defaultChecked={initial.negotiable} />
          </div>
        </div>
      </Section>

      <Section title="Description">
        <div className="space-y-5">
          <LocalizedField name="description" label="About this vehicle" multiline rows={6} required defaultValue={initial.description} error={err["description.en"]} />
          <LocalizedField name="condition_notes" label="Condition notes" multiline rows={3} defaultValue={initial.condition_notes} hint="Optional, e.g. “Original paint. No accident history.”" />
        </div>
      </Section>

      <Section title="Status">
        <div className="grid gap-3 sm:grid-cols-3">
          <Toggle name="published" label="Visible on website" defaultChecked={initial.published} />
          <Toggle name="featured" label="Featured (shown first)" defaultChecked={initial.featured} />
          <Toggle name="sold" label="Sold" defaultChecked={initial.sold} />
        </div>
      </Section>

      <Section title="Web address">
        <Field label="URL name" error={err.slug} hint={isNew ? "Filled in automatically. Changing it later breaks links shared earlier." : "Changing this breaks links that were shared earlier."}>
          <div className="flex items-center rounded-[0.6rem] border border-line bg-panel focus-within:border-gold">
            <span className="hidden pl-3 text-sm text-mist sm:inline">/inventory/</span>
            <input
              name="slug"
              value={shownSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              className="min-h-[2.9rem] w-full bg-transparent px-3 text-sm outline-none sm:pl-0.5"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
        </Field>
      </Section>

      {/* Save bar: stays visible above the phone tab bar */}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex gap-3 border-t border-line bg-ink/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border lg:bottom-4">
        <Link href="/admin/vehicles" className="btn btn-ghost flex-1 sm:flex-none">
          <span className="btn-label">Cancel</span>
        </Link>
        <button type="submit" disabled={saving || uploading} className="btn btn-gold flex-[2] disabled:opacity-60 sm:ml-auto sm:flex-none sm:px-10">
          <span className="btn-label">{saving ? "Saving…" : uploading ? "Uploading photos…" : isNew ? "Add vehicle" : "Save changes"}</span>
        </button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
      <h2 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">{title}</h2>
      {children}
    </section>
  );
}

export function Field({ label, required, error, hint, children }: { label: string; required?: boolean; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-mist">
        {label}
        {required && <span className="text-gold"> *</span>}
      </span>
      {children}
      {error ? <span className="mt-1.5 block text-sm text-red-300">{error}</span> : hint ? <span className="mt-1.5 block text-xs text-mist">{hint}</span> : null}
    </label>
  );
}

export function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-2.5">
      <span className="text-sm">{label}</span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-cream/15 transition-colors peer-checked:bg-gold peer-focus-visible:outline-2 peer-focus-visible:outline-gold-light" />
        <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-cream transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
