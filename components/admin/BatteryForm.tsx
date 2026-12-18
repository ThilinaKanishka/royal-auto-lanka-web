"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { deleteBatteryCheck, saveBatteryCheck, type BatteryFormState } from "@/app/admin/actions/battery";
import { HYBRID_RESULTS, type BatteryCheck } from "@/lib/battery";
import LocalizedField from "./LocalizedField";
import PhotoManager from "./PhotoManager";
import { Field } from "./VehicleForm";

const RESULT_LABELS = { excellent: "Excellent", good: "Good", fair: "Fair", weak: "Weak (replace soon)" } as const;

export default function BatteryForm({ vehicleId, fuel, initial, folder }: { vehicleId: string; fuel: "hybrid" | "electric"; initial: BatteryCheck | null; folder: string }) {
  const [state, formAction, saving] = useActionState<BatteryFormState, FormData>(saveBatteryCheck.bind(null, vehicleId), {});
  const [, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();
  const [uploading, setUploading] = useState(false);
  const err = state.errors ?? {};

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (uploading) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Check date" required error={err.checked_on}>
          <input type="date" name="checked_on" defaultValue={initial?.checkedOn ?? ""} className="field" />
        </Field>

        {fuel === "electric" ? (
          <>
            <Field label="Capacity bars (out of 12)" error={err.capacity_bars} hint="Nissan Leaf: the small bars next to the charge gauge">
              <input name="capacity_bars" inputMode="numeric" defaultValue={initial?.capacityBars ?? ""} placeholder="e.g. 11" className="field" />
            </Field>
            <Field label="State of health (%)" error={err.soh_percent} hint="e.g. from LeafSpy. Bars or health is required">
              <input name="soh_percent" inputMode="decimal" defaultValue={initial?.sohPercent ?? ""} placeholder="e.g. 82.5" className="field" />
            </Field>
          </>
        ) : (
          <>
            <Field label="Test result" required error={err.hybrid_result}>
              <select name="hybrid_result" defaultValue={initial?.hybridResult ?? ""} className="field">
                <option value="">Choose…</option>
                {HYBRID_RESULTS.map((r) => (
                  <option key={r} value={r}>{RESULT_LABELS[r]}</option>
                ))}
              </select>
            </Field>
            <Field label="Health (%), if the tester gives one" error={err.soh_percent} hint="Optional">
              <input name="soh_percent" inputMode="decimal" defaultValue={initial?.sohPercent ?? ""} className="field" />
            </Field>
          </>
        )}
      </div>

      <LocalizedField
        name="battery_notes"
        label="Notes"
        multiline
        rows={3}
        defaultValue={initial?.notes}
        hint={fuel === "hybrid" ? "e.g. “Block voltages even. Cooling fan cleaned.”" : "e.g. “42 quick charges. Range test 160 km.”"}
      />

      <div>
        <p className="mb-1.5 text-sm text-mist">Photo of the test screen</p>
        <PhotoManager name="photo" folder={folder} defaultValue={initial?.photo ? [initial.photo] : []} max={1} onBusyChange={setUploading} />
      </div>

      {(state.savedAt || state.message) && (
        <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${state.ok ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" : "border-red-400/30 bg-red-500/10 text-red-200"}`}>
          {state.ok ? "Battery check saved. It shows on the vehicle page." : state.message}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving || uploading} className="btn btn-gold flex-[2] disabled:opacity-60 sm:flex-none sm:px-10">
          <span className="btn-label">{saving ? "Saving…" : uploading ? "Uploading photo…" : "Save battery check"}</span>
        </button>
        {initial && (
          <button
            type="button"
            disabled={deleting}
            onClick={() => {
              if (!confirm("Delete this battery check and its photo?")) return;
              startDelete(async () => {
                const r = await deleteBatteryCheck(vehicleId);
                if (r.ok) location.reload();
              });
            }}
            className="btn btn-ghost flex-1 sm:flex-none"
          >
            <span className="btn-label">{deleting ? "Deleting…" : "Delete check"}</span>
          </button>
        )}
      </div>
    </form>
  );
}
