"use client";

import { useActionState, useState, type ReactNode } from "react";
import { saveOwnershipRates, type OwnershipState } from "@/app/admin/actions/ownership";
import { BODY_LABEL, BODY_TYPES } from "@/lib/specs";
import { RIM_SIZES, type OwnershipRates } from "@/lib/ownership-cost";

const FUELS = [
  { key: "petrol", label: "Petrol" },
  { key: "diesel", label: "Diesel" },
  { key: "hybrid", label: "Hybrid" },
  { key: "electric", label: "Electric" },
] as const;

export default function OwnershipRatesAdmin({ rates, updated }: { rates: OwnershipRates; updated: string | null }) {
  const [state, action, saving] = useActionState<OwnershipState, FormData>(saveOwnershipRates, {});
  const [bands, setBands] = useState(() => rates.licenceBands.map((b, i) => ({ id: i, ...b })));

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="bandCount" value={bands.length} />

      <Section title="Revenue licence (LKR per year)" hint="The first band whose “up to cc” is at least the engine size is used. Leave “up to cc” empty for the last band (no limit).">
        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_1fr_1fr_2.5rem] gap-2 text-xs text-mist">
            <span>Up to cc</span>
            <span>Petrol</span>
            <span>Diesel</span>
            <span />
          </div>
          {bands.map((b, i) => (
            <div key={b.id} className="grid grid-cols-[1fr_1fr_1fr_2.5rem] gap-2">
              <input name={`band.${i}.maxCc`} inputMode="numeric" defaultValue={b.maxCc ?? ""} placeholder="no limit" className="field" aria-label={`Band ${i + 1} up to cc`} />
              <input name={`band.${i}.petrol`} inputMode="numeric" defaultValue={b.petrol} className="field" aria-label={`Band ${i + 1} petrol`} />
              <input name={`band.${i}.diesel`} inputMode="numeric" defaultValue={b.diesel} className="field" aria-label={`Band ${i + 1} diesel`} />
              <button type="button" onClick={() => setBands((all) => all.filter((x) => x.id !== b.id))} aria-label={`Remove band ${i + 1}`} className="rounded-lg border border-line text-mist hover:border-red-400 hover:text-red-300">
                ×
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setBands((all) => [...all, { id: Date.now(), maxCc: null, petrol: 0, diesel: 0 }])} className="text-sm text-gold hover:text-gold-light">
            + Add band
          </button>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Num name="licenceElectric" label="Electric vehicles (LKR per year)" value={rates.licenceElectric} />
          <Num name="licenceHybridPercent" label="Hybrid: % of the petrol fee" value={rates.licenceHybridPercent} />
        </div>
      </Section>

      <Section title="Insurance" hint="Comprehensive insurance per year, as a % of the vehicle's value that year (the value falls each year).">
        <Num name="insurancePercent" label="% of value per year" value={rates.insurancePercent} />
      </Section>

      <Section title="Service and repairs (LKR per km)" hint="By body type. The fuel % below scales it (e.g. electric 60 = 60% of the listed cost).">
        <Grid>
          {BODY_TYPES.map((b) => (
            <Num key={b} name={`servicePerKm.${b}`} label={BODY_LABEL[b]} value={rates.servicePerKm[b]} />
          ))}
        </Grid>
        <div className="mt-4">
          <Grid>
            {FUELS.map((f) => (
              <Num key={f.key} name={`serviceFuelPercent.${f.key}`} label={`${f.label} %`} value={rates.serviceFuelPercent[f.key]} />
            ))}
          </Grid>
        </div>
      </Section>

      <Section title="Tyres (LKR per tyre)" hint="By rim size. A set of 4 is replaced every “tyre life” km.">
        <Grid>
          {RIM_SIZES.map((r) => (
            <Num key={r} name={`tyrePrice.${r}`} label={`${r} inch`} value={rates.tyrePrice[`${r}`]} />
          ))}
        </Grid>
        <div className="mt-4 max-w-xs">
          <Num name="tyreLifeKm" label="Tyre life (km)" value={rates.tyreLifeKm} />
        </div>
      </Section>

      <Section title="Resale value" hint="Value lost over 5 years, in %, by body type. The fuel adjustment is added in percentage points (e.g. electric +10, diesel −3).">
        <Grid>
          {BODY_TYPES.map((b) => (
            <Num key={b} name={`depreciation5y.${b}`} label={`${BODY_LABEL[b]} %`} value={rates.depreciation5y[b]} />
          ))}
        </Grid>
        <div className="mt-4">
          <Grid>
            {FUELS.map((f) => (
              <Num key={f.key} name={`depreciationFuelAdjust.${f.key}`} label={`${f.label} ± points`} value={rates.depreciationFuelAdjust[f.key]} />
            ))}
          </Grid>
        </div>
      </Section>

      <Section title="Electric vehicles" hint="Fuel prices for petrol and diesel come from Tools › Fuel prices.">
        <Grid>
          <Num name="evKwhPer100Km" label="kWh per 100 km" value={rates.evKwhPer100Km} />
          <Num name="electricityPerKwh" label="Electricity (LKR per kWh)" value={rates.electricityPerKwh} />
        </Grid>
      </Section>

      {(state.savedAt || state.message) && (
        <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${state.ok ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" : "border-red-400/30 bg-red-500/10 text-red-200"}`}>
          {state.ok ? "Saved. The calculator shows today as the “last updated” date." : state.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={saving} className="btn btn-gold px-10 disabled:opacity-60">
          <span className="btn-label">{saving ? "Saving…" : "Save rates"}</span>
        </button>
        <span className="text-xs text-mist">{updated ? `Last updated ${updated}` : "Not saved yet: the calculator uses the example rates."}</span>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
      <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">{title}</h2>
      <p className="mt-2 mb-4 text-sm text-mist">{hint}</p>
      {children}
    </section>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{children}</div>;
}

function Num({ name, label, value }: { name: string; label: string; value: number }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-mist">{label}</span>
      <input name={name} inputMode="decimal" defaultValue={value} className="field" />
    </label>
  );
}
