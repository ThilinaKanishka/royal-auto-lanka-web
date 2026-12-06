"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteTaxComponent, reorderTaxComponents, saveTaxComponent, saveTaxSettings } from "@/app/admin/actions/calculators";
import { TAX_KINDS, TAX_VEHICLE_TYPES, type TaxBand, type TaxComponent, type TaxKind, type TaxSettings } from "@/lib/calculators";
import { FUELS } from "@/lib/vehicles";
import type { Localized } from "@/lib/i18n-content";
import LangTabs, { type LangCode } from "../LangTabs";
import { Notice, Section } from "../ui";
import { IconArrowDown, IconArrowUp, IconEdit, IconPlus, IconTrash } from "../icons";

const KIND_LABEL: Record<TaxKind, string> = {
  percent: "Percentage of a base",
  per_unit: "Rate per cc (per kW for electric)",
  fixed: "Fixed amount",
};
const fmt = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(n);

type Msg = { ok: boolean; text: string } | null;

export default function TaxAdmin({ components, settings, updated }: { components: TaxComponent[]; settings: TaxSettings; updated: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, done?: () => void) => {
    setMsg(null);
    start(async () => {
      const res = await fn();
      setMsg({ ok: res.ok, text: res.message ?? (res.ok ? "Saved." : "Could not save") });
      if (res.ok) {
        done?.();
        router.refresh();
      }
    });
  };

  const move = (i: number, d: -1 | 1) => {
    const ids = components.map((c) => c.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => reorderTaxComponents(ids));
  };

  return (
    <div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      <RateForm settings={settings} pending={pending} onSave={(s) => run(() => saveTaxSettings(s))} />

      <Section
        title="Tax components"
        description="Worked out from top to bottom. Each component uses the first band (row) that matches the vehicle; with no matching band it is left out. The website shows the result as an estimate."
        action={
          <button type="button" onClick={() => setEditing("new")} className="btn btn-gold min-h-10 px-4">
            <IconPlus /> <span className="btn-label">Add component</span>
          </button>
        }
      >
        {updated && <p className="-mt-2 mb-4 text-xs text-mist">Rates last changed {updated}</p>}
        {editing === "new" && (
          <ComponentEditor
            others={components}
            pending={pending}
            onCancel={() => setEditing(null)}
            onSave={(input) => run(() => saveTaxComponent(null, input), () => setEditing(null))}
          />
        )}
        <ol className="space-y-3">
          {components.map((c, i) =>
            editing === c.id ? (
              <li key={c.id}>
                <ComponentEditor
                  initial={c}
                  others={components.filter((o) => o.id !== c.id)}
                  pending={pending}
                  onCancel={() => setEditing(null)}
                  onSave={(input) => run(() => saveTaxComponent(c.id, input), () => setEditing(null))}
                />
              </li>
            ) : (
              <li key={c.id} className={`rounded-xl border border-line bg-panel/60 p-4 ${c.active ? "" : "opacity-60"}`}>
                <div className="flex flex-wrap items-start gap-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-xs text-mist">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {c.name.en} <span className="font-mono text-xs text-mist">({c.code})</span>
                      {!c.active && <span className="ml-2 rounded-full bg-cream/10 px-2 py-0.5 text-xs">Switched off</span>}
                    </p>
                    <p className="mt-0.5 text-xs text-mist">
                      {KIND_LABEL[c.kind]}
                      {c.kind === "percent" &&
                        ` · base: ${[c.baseCif ? `CIF${c.cifUpliftPercent ? ` + ${fmt(c.cifUpliftPercent)}%` : ""}` : "", ...c.baseComponents].filter(Boolean).join(" + ") || "nothing"}`}
                      {` · ${c.bands.length} band${c.bands.length === 1 ? "" : "s"}`}
                    </p>
                    <BandSummary bands={c.bands} kind={c.kind} />
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button type="button" aria-label="Move up" disabled={pending || i === 0} onClick={() => move(i, -1)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream/10 disabled:opacity-30">
                      <IconArrowUp width={16} height={16} />
                    </button>
                    <button type="button" aria-label="Move down" disabled={pending || i === components.length - 1} onClick={() => move(i, 1)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream/10 disabled:opacity-30">
                      <IconArrowDown width={16} height={16} />
                    </button>
                    <button type="button" aria-label={`Edit ${c.name.en}`} onClick={() => setEditing(c.id)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream/10">
                      <IconEdit width={16} height={16} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${c.name.en}`}
                      disabled={pending}
                      onClick={() => confirm(`Delete “${c.name.en}” and all its bands?`) && run(() => deleteTaxComponent(c.id))}
                      className="grid h-9 w-9 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10"
                    >
                      <IconTrash width={15} height={15} />
                    </button>
                  </div>
                </div>
              </li>
            ),
          )}
        </ol>
      </Section>
    </div>
  );
}

function BandSummary({ bands, kind }: { bands: TaxBand[]; kind: TaxKind }) {
  if (!bands.length) return <p className="mt-2 text-xs text-red-300">No bands: this component never applies.</p>;
  const shown = bands.slice(0, 4);
  return (
    <ul className="mt-2 space-y-0.5 text-xs text-cream/75">
      {shown.map((b) => (
        <li key={b.id}>
          {describeBand(b)} → <strong className="text-cream">{kind === "percent" ? `${fmt(b.rate)}%` : kind === "per_unit" ? `LKR ${fmt(b.rate)} each` : `LKR ${fmt(b.fixedAmount)}`}</strong>
          {b.threshold ? ` above LKR ${fmt(b.threshold)}` : ""}
          {b.minimum ? ` (min. LKR ${fmt(b.minimum)})` : ""}
        </li>
      ))}
      {bands.length > shown.length && <li className="text-mist">… and {bands.length - shown.length} more</li>}
    </ul>
  );
}

function describeBand(b: TaxBand) {
  const parts = [
    b.fuels.length ? b.fuels.join("/") : "all fuels",
    b.vehicleTypes.length ? b.vehicleTypes.join("/") : "",
    b.capacityFrom !== null || b.capacityTo !== null ? `${b.capacityFrom ?? 0}–${b.capacityTo ?? "∞"}` : "",
    b.ageMin !== null || b.ageMax !== null ? `age ${b.ageMin ?? 0}–${b.ageMax ?? "∞"}` : "",
  ];
  return parts.filter(Boolean).join(", ");
}

function RateForm({ settings, pending, onSave }: { settings: TaxSettings; pending: boolean; onSave: (s: { jpyToLkr: number; effectiveFrom: string }) => void }) {
  const [rate, setRate] = useState(String(settings.jpyToLkr));
  const [date, setDate] = useState(settings.effectiveFrom);
  return (
    <Section title="Exchange rate" description="Used when a visitor enters the CIF value in Japanese yen.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ jpyToLkr: Number(rate.replace(",", ".")), effectiveFrom: date });
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <label className="block">
          <span className="mb-1 block text-xs text-mist">1 JPY = … LKR</span>
          <input value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" className="field w-36" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Effective from</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
        </label>
        <button type="submit" disabled={pending} className="btn btn-gold min-h-[2.9rem] px-6 disabled:opacity-60">
          <span className="btn-label">Save rate</span>
        </button>
      </form>
    </Section>
  );
}

// ---------------------------------------------------------------------------
type BandDraft = Record<"ageMin" | "ageMax" | "capacityFrom" | "capacityTo" | "rate" | "fixedAmount" | "threshold" | "minimum", string> & {
  key: string;
  vehicleTypes: string[];
  fuels: string[];
};
const s = (n: number | null) => (n === null ? "" : String(n));
const toDraft = (b: TaxBand): BandDraft => ({
  key: b.id,
  vehicleTypes: b.vehicleTypes,
  fuels: b.fuels,
  ageMin: s(b.ageMin),
  ageMax: s(b.ageMax),
  capacityFrom: s(b.capacityFrom),
  capacityTo: s(b.capacityTo),
  rate: s(b.rate),
  fixedAmount: b.fixedAmount ? s(b.fixedAmount) : "",
  threshold: b.threshold ? s(b.threshold) : "",
  minimum: b.minimum ? s(b.minimum) : "",
});
const newBand = (): BandDraft => ({ key: crypto.randomUUID(), vehicleTypes: [], fuels: [], ageMin: "", ageMax: "", capacityFrom: "", capacityTo: "", rate: "", fixedAmount: "", threshold: "", minimum: "" });
const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(/,/g, "")));

function ComponentEditor({
  initial,
  others,
  pending,
  onSave,
  onCancel,
}: {
  initial?: TaxComponent;
  others: TaxComponent[];
  pending: boolean;
  onSave: (input: Parameters<typeof saveTaxComponent>[1]) => void;
  onCancel: () => void;
}) {
  const [lang, setLang] = useState<LangCode>("en");
  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState<Localized>(initial?.name ?? { en: "", si: "", ta: "" });
  const [description, setDescription] = useState<Localized>(initial?.description ?? { en: "", si: "", ta: "" });
  const [kind, setKind] = useState<TaxKind>(initial?.kind ?? "percent");
  const [baseCif, setBaseCif] = useState(initial?.baseCif ?? true);
  const [uplift, setUplift] = useState(String(initial?.cifUpliftPercent ?? 0));
  const [baseComponents, setBaseComponents] = useState<string[]>(initial?.baseComponents ?? []);
  const [active, setActive] = useState(initial?.active ?? true);
  const [bands, setBands] = useState<BandDraft[]>(initial?.bands.map(toDraft) ?? [newBand()]);

  const setBand = (key: string, patch: Partial<BandDraft>) => setBands((bs) => bs.map((b) => (b.key === key ? { ...b, ...patch } : b)));
  const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const moveBand = (i: number, d: -1 | 1) =>
    setBands((bs) => {
      const j = i + d;
      if (j < 0 || j >= bs.length) return bs;
      const next = [...bs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const unitLabel = kind === "percent" ? "Rate (%)" : kind === "per_unit" ? "Rate (LKR per cc / kW)" : "Rate (not used)";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      code: code.trim(),
      name: { en: name.en, si: name.si ?? "", ta: name.ta ?? "" },
      description: { en: description.en, si: description.si ?? "", ta: description.ta ?? "" },
      kind,
      baseCif,
      cifUpliftPercent: Number(uplift) || 0,
      baseComponents,
      active,
      bands: bands.map((b) => ({
        vehicleTypes: b.vehicleTypes as (typeof TAX_VEHICLE_TYPES)[number][],
        fuels: b.fuels,
        ageMin: num(b.ageMin),
        ageMax: num(b.ageMax),
        capacityFrom: num(b.capacityFrom),
        capacityTo: num(b.capacityTo),
        rate: num(b.rate) ?? 0,
        fixedAmount: num(b.fixedAmount) ?? 0,
        threshold: num(b.threshold) ?? 0,
        minimum: num(b.minimum) ?? 0,
      })),
    });
  }

  const chip = (on: boolean) => `rounded-full border px-2.5 py-1 text-xs ${on ? "border-gold bg-gold/20 text-gold-light" : "border-line text-cream/60 hover:text-cream"}`;
  const small = "field min-h-9 py-1.5 text-sm";

  return (
    <form onSubmit={submit} className="mb-4 rounded-2xl border border-gold/40 bg-panel/70 p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <label className="block">
            <span className="mb-1 block text-xs text-mist">Code *</span>
            <input value={code} onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} placeholder="vat" className="field font-mono" />
          </label>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-xs text-mist">Name and explanation (shown on the website)</span>
              <LangTabs label="Name" value={lang} onChange={setLang} filled={{ en: !!name.en, si: !!name.si, ta: !!name.ta }} />
            </div>
            <input lang={lang} value={name[lang] ?? ""} onChange={(e) => setName({ ...name, [lang]: e.target.value })} placeholder={lang === "en" ? "Name *" : name.en ? `= ${name.en}` : "Name"} className="field" />
            <input
              lang={lang}
              value={description[lang] ?? ""}
              onChange={(e) => setDescription({ ...description, [lang]: e.target.value })}
              placeholder={lang === "en" ? "Short explanation (optional)" : description.en ? `= ${description.en}` : "Explanation"}
              className="field mt-2 text-sm"
            />
          </div>
        </div>
        <label className="flex items-center gap-2 self-start text-sm sm:mt-6">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-[#b59a6e]" />
          Switched on
        </label>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs text-mist">How it is worked out</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as TaxKind)} className="field">
            {TAX_KINDS.map((k) => (
              <option key={k} value={k}>{KIND_LABEL[k]}</option>
            ))}
          </select>
        </label>
        {kind === "percent" && (
          <div>
            <span className="mb-1 block text-xs text-mist">The percentage is taken of</span>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-sm">
                <input type="checkbox" checked={baseCif} onChange={(e) => setBaseCif(e.target.checked)} className="h-4 w-4 accent-[#b59a6e]" /> CIF
              </label>
              {baseCif && (
                <label className="flex items-center gap-1 text-sm">
                  +<input value={uplift} onChange={(e) => setUplift(e.target.value)} inputMode="decimal" className={`${small} w-16`} aria-label="CIF uplift percent" />%
                </label>
              )}
              {others.map((o) => (
                <button key={o.code} type="button" aria-pressed={baseComponents.includes(o.code)} onClick={() => setBaseComponents(toggleIn(baseComponents, o.code))} className={chip(baseComponents.includes(o.code))}>
                  + {o.name.en}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-mist">Only components above this one in the list are counted.</p>
          </div>
        )}
      </div>

      <div className="mt-5">
        <p className="mb-2 text-sm font-medium">Bands</p>
        <p className="mb-3 text-xs text-mist">
          Leave a condition empty to match everything. Capacity: more than “from”, up to and including “to” (cc, or kW for electric). Age in whole years (0 = less than 1 year).
        </p>
        <div className="space-y-2">
          {bands.map((b, i) => (
            <div key={b.key} className="rounded-xl border border-line bg-ink/40 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-mist">#{i + 1}</span>
                {FUELS.map((f) => (
                  <button key={f} type="button" aria-pressed={b.fuels.includes(f)} onClick={() => setBand(b.key, { fuels: toggleIn(b.fuels, f) })} className={chip(b.fuels.includes(f))}>
                    {f}
                  </button>
                ))}
                <span className="mx-1 h-4 w-px bg-line" />
                {TAX_VEHICLE_TYPES.map((v) => (
                  <button key={v} type="button" aria-pressed={b.vehicleTypes.includes(v)} onClick={() => setBand(b.key, { vehicleTypes: toggleIn(b.vehicleTypes, v) })} className={chip(b.vehicleTypes.includes(v))}>
                    {v}
                  </button>
                ))}
                <span className="ml-auto flex">
                  <button type="button" aria-label="Move band up" onClick={() => moveBand(i, -1)} disabled={i === 0} className="grid h-8 w-8 place-items-center rounded-full disabled:opacity-30">
                    <IconArrowUp width={15} height={15} />
                  </button>
                  <button type="button" aria-label="Move band down" onClick={() => moveBand(i, 1)} disabled={i === bands.length - 1} className="grid h-8 w-8 place-items-center rounded-full disabled:opacity-30">
                    <IconArrowDown width={15} height={15} />
                  </button>
                  <button type="button" aria-label="Delete band" onClick={() => setBands(bands.filter((x) => x.key !== b.key))} className="grid h-8 w-8 place-items-center rounded-full text-red-300/80">
                    <IconTrash width={14} height={14} />
                  </button>
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                {(
                  [
                    ["capacityFrom", "Capacity from"],
                    ["capacityTo", "Capacity to"],
                    ["ageMin", "Age from"],
                    ["ageMax", "Age to"],
                    ["rate", unitLabel],
                    ["threshold", "Only above (LKR)"],
                    ["minimum", "Minimum (LKR)"],
                    ["fixedAmount", "Plus fixed (LKR)"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="block">
                    <span className="mb-0.5 block text-[0.68rem] leading-tight text-mist">{label}</span>
                    <input value={b[k]} onChange={(e) => setBand(b.key, { [k]: e.target.value })} inputMode="decimal" className={small} />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setBands([...bands, newBand()])} className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs hover:border-gold">
          <IconPlus width={15} height={15} /> Add band
        </button>
      </div>

      <div className="mt-5 flex gap-2">
        <button type="submit" disabled={pending} className="btn btn-gold min-h-10 px-6 disabled:opacity-60">
          <span className="btn-label">{pending ? "Saving…" : "Save component"}</span>
        </button>
        <button type="button" onClick={onCancel} className="btn btn-ghost min-h-10 px-5">
          <span className="btn-label">Cancel</span>
        </button>
      </div>
    </form>
  );
}
