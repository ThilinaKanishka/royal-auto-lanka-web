"use client";

import { useActionState } from "react";
import { saveCarFinderSettings, type CarFinderState } from "@/app/admin/actions/car-finder";
import { DEFAULT_FINDER_SETTINGS, WEIGHT_KEYS, type FinderSettings, type WeightKey } from "@/lib/car-finder";

const WEIGHT_INFO: Record<WeightKey, { label: string; hint: string }> = {
  budget: { label: "Budget", hint: "The generation's price range (Models & grades) against the chosen budget. No price = neutral." },
  seats: { label: "Seats", hint: "Enough seats for the family size." },
  fuel: { label: "Fuel", hint: "Matches the fuel preference (also a filter when a fuel is chosen)." },
  body: { label: "Body type", hint: "Matches car / SUV / van / pickup (also a filter when one is chosen)." },
  economy: { label: "Fuel economy", hint: "Best km per litre. Counts up to 2× more for long daily distances." },
  roads: { label: "Roads", hint: "City: compact. Village / hill: SUV, pickup or 4WD (ground clearance isn't in the specs data)." },
  priority: { label: "What matters most", hint: "Fuel saving, comfort, space, low maintenance or resale value." },
};

export default function CarFinderAdmin({ settings, updated }: { settings: FinderSettings; updated: string | null }) {
  const [state, action, saving] = useActionState<CarFinderState, FormData>(saveCarFinderSettings, {});

  return (
    <form action={action} className="space-y-6">
      <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Scoring weights (0 to 10)</h2>
        <p className="mt-2 mb-4 text-sm text-mist">A higher number makes that part count more. 0 turns it off. The match % is the weighted average.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {WEIGHT_KEYS.map((k) => (
            <label key={k} className="block">
              <span className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                {WEIGHT_INFO[k].label}
                <span className="text-xs text-mist">default {DEFAULT_FINDER_SETTINGS.weights[k]}</span>
              </span>
              <input name={`w_${k}`} inputMode="decimal" defaultValue={settings.weights[k]} className="field" />
              <span className="mt-1.5 block text-xs text-mist">{WEIGHT_INFO[k].hint}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Brand lists</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm">“Low maintenance” brands</span>
            <textarea name="lowMaintenanceBrands" rows={3} defaultValue={settings.lowMaintenanceBrands.join(", ")} className="field min-h-24" />
            <span className="mt-1.5 block text-xs text-mist">Separated by commas. Parts easy to find and affordable.</span>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm">“Resale value” brands</span>
            <textarea name="strongResaleBrands" rows={3} defaultValue={settings.strongResaleBrands.join(", ")} className="field min-h-24" />
            <span className="mt-1.5 block text-xs text-mist">Separated by commas. Brands that keep their value best.</span>
          </label>
        </div>
      </section>

      {(state.savedAt || state.message) && (
        <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${state.ok ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" : "border-red-400/30 bg-red-500/10 text-red-200"}`}>
          {state.ok ? "Saved. The quiz uses the new weights straight away." : state.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={saving} className="btn btn-gold px-10 disabled:opacity-60">
          <span className="btn-label">{saving ? "Saving…" : "Save"}</span>
        </button>
        {updated && <span className="text-xs text-mist">Last changed {updated}</span>}
      </div>
    </form>
  );
}
