"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { saveServiceBook, type BookFormState } from "@/app/admin/actions/service-books";
import { BOOK_LANGS, type BookLang } from "@/lib/service-books";
import { Field, SaveBar, Toggle } from "../ui";

export type SoldVehicleOption = { id: string; name: string; year: number; image: string | null; soldOn: string | null };

export type BookFormValues = {
  id: string | null;
  vehicleId: string | null;
  vehicleName: string;
  vehicleYear: number | null;
  vehicleImage: string | null;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  language: BookLang;
  saleDate: string;
  licenceExpiry: string;
  insuranceExpiry: string;
  nextServiceDate: string;
  nextServiceKm: number | null;
  remindersEnabled: boolean;
};

const LANG_LABELS: Record<BookLang, string> = { en: "English", si: "Sinhala", ta: "Tamil" };

export default function BookForm({ initial, vehicles }: { initial: BookFormValues; vehicles: SoldVehicleOption[] }) {
  const [state, formAction, saving] = useActionState<BookFormState, FormData>(saveServiceBook.bind(null, initial.id), {});
  const [, startTransition] = useTransition();
  const [vehicle, setVehicle] = useState({ id: initial.vehicleId ?? "", name: initial.vehicleName, year: initial.vehicleYear?.toString() ?? "", image: initial.vehicleImage ?? "" });
  const [saleDate, setSaleDate] = useState(initial.saleDate);
  const err = state.errors ?? {};

  function pickVehicle(id: string) {
    const v = vehicles.find((x) => x.id === id);
    if (!v) return setVehicle((cur) => ({ ...cur, id: "" }));
    setVehicle({ id: v.id, name: v.name, year: String(v.year), image: v.image ?? "" });
    if (v.soldOn && !initial.id) setSaleDate(v.soldOn);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {state.message && (
        <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {state.message}
        </p>
      )}

      <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">Vehicle</h2>
        <input type="hidden" name="vehicle_id" value={vehicle.id} />
        <input type="hidden" name="vehicle_image" value={vehicle.image} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Sold vehicle from the stock list" hint="Fills in the name, year and photo. The book keeps working if the listing is deleted later.">
              <select value={vehicle.id} onChange={(e) => pickVehicle(e.target.value)} className="field">
                <option value="">Not from the list (type it below)</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.year} {v.name}
                    {v.soldOn ? ` · sold ${v.soldOn}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Vehicle" required error={err.vehicle_name}>
            <input name="vehicle_name" value={vehicle.name} onChange={(e) => setVehicle({ ...vehicle, name: e.target.value })} maxLength={120} className="field" placeholder="e.g. Toyota Aqua" />
          </Field>
          <Field label="Year" error={err.vehicle_year}>
            <input name="vehicle_year" value={vehicle.year} onChange={(e) => setVehicle({ ...vehicle, year: e.target.value })} inputMode="numeric" className="field" placeholder="e.g. 2018" />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">Buyer</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Buyer name" required error={err.buyer_name}>
            <input name="buyer_name" defaultValue={initial.buyerName} maxLength={80} className="field" autoComplete="off" />
          </Field>
          <Field label="Phone (WhatsApp)" required error={err.buyer_phone}>
            <input name="buyer_phone" type="tel" defaultValue={initial.buyerPhone} maxLength={30} className="field" placeholder="077 123 4567" autoComplete="off" />
          </Field>
          <Field label="Email" error={err.buyer_email} hint="Optional. With an email, reminders are also sent automatically.">
            <input name="buyer_email" type="email" defaultValue={initial.buyerEmail} className="field" autoComplete="off" />
          </Field>
          <Field label="Language" required error={err.language} hint="For the buyer's page, emails and WhatsApp messages">
            <select name="language" defaultValue={initial.language} className="field">
              {BOOK_LANGS.map((l) => (
                <option key={l} value={l}>{LANG_LABELS[l]}</option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">Dates</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sale date" required error={err.sale_date}>
            <input type="date" name="sale_date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} className="field" />
          </Field>
          <Field label="Revenue licence expiry" error={err.licence_expiry}>
            <input type="date" name="licence_expiry" defaultValue={initial.licenceExpiry} className="field" />
          </Field>
          <Field label="Insurance expiry" error={err.insurance_expiry}>
            <input type="date" name="insurance_expiry" defaultValue={initial.insuranceExpiry} className="field" />
          </Field>
          <Field label="Next service date" error={err.next_service_date}>
            <input type="date" name="next_service_date" defaultValue={initial.nextServiceDate} className="field" />
          </Field>
          <Field label="Next service at (km)" error={err.next_service_km} hint="Shown on the buyer's page. Reminders go by date only.">
            <input name="next_service_km" defaultValue={initial.nextServiceKm ?? ""} inputMode="numeric" className="field" placeholder="e.g. 65000" />
          </Field>
        </div>
        <div className="mt-4 max-w-md">
          <Toggle name="reminders_enabled" label="Send reminders 14 days before each date" defaultChecked={initial.remindersEnabled} />
        </div>
      </section>

      <SaveBar cancelHref={initial.id ? `/admin/service-books/${initial.id}` : "/admin/service-books"} saving={saving} label={initial.id ? "Save changes" : "Create service book"} />
    </form>
  );
}
