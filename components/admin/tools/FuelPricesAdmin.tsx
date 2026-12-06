"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveFuelPrices } from "@/app/admin/actions/calculators";
import { FUEL_GRADES, type FuelGrade, type FuelPrices } from "@/lib/calculators";
import { Notice } from "../ui";

const LABELS: Record<FuelGrade, string> = { petrol92: "Petrol 92 Octane", petrol95: "Petrol 95 Octane", autoDiesel: "Auto Diesel", superDiesel: "Super Diesel" };

export default function FuelPricesAdmin({ prices, updated }: { prices: FuelPrices; updated: string | null }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<FuelGrade, string>>(() => Object.fromEntries(FUEL_GRADES.map((g) => [g, String(prices[g])])) as Record<FuelGrade, string>);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        start(async () => {
          const res = await saveFuelPrices(Object.fromEntries(FUEL_GRADES.map((g) => [g, Number(values[g].replace(/,/g, ""))])));
          setMsg({ ok: res.ok, text: res.ok ? "Fuel prices saved. The calculator shows them now." : (res.message ?? "Could not save") });
          if (res.ok) router.refresh();
        });
      }}
      className="rounded-2xl border border-line bg-panel/60 p-5"
    >
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        {FUEL_GRADES.map((g) => (
          <label key={g} className="block">
            <span className="mb-1 block text-sm">{LABELS[g]}</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-mist">LKR</span>
              <input value={values[g]} onChange={(e) => setValues({ ...values, [g]: e.target.value })} inputMode="decimal" className="field" />
              <span className="text-sm whitespace-nowrap text-mist">per litre</span>
            </div>
          </label>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="btn btn-gold min-h-11 px-6 disabled:opacity-60">
          <span className="btn-label">{pending ? "Saving…" : "Save prices"}</span>
        </button>
        {updated && <span className="text-xs text-mist">Last updated {updated}</span>}
      </div>
    </form>
  );
}
