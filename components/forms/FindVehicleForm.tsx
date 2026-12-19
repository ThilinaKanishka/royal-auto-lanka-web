"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { submitFindVehicle } from "@/app/actions/forms";
import { FUELS, formatNumber } from "@/lib/vehicles";
import { usePublicForm } from "./usePublicForm";
import FormGuard from "./FormGuard";
import { FormError, FormField, PrivacyNote, SubmitButton, SuccessPanel } from "./FormBits";

const field = (error?: string) => ({ className: "field", "aria-invalid": error ? true : undefined });

export default function FindVehicleForm({ brands, models }: { brands: string[]; models: Record<string, string[]> }) {
  const t = useTranslations("forms");
  const tf = useTranslations("findVehicle");
  const tv = useTranslations("vehicle");
  const locale = useLocale();
  const [brand, setBrand] = useState("");
  const modelRef = useRef<HTMLInputElement>(null);
  // ?brand=Toyota&model=Vitz (e.g. from the Vehicle Assistant) fills the form, read after hydration
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const b = params.get("brand")?.trim().slice(0, 60);
    const m = params.get("model")?.trim().slice(0, 60);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial state comes from the URL
    if (b) setBrand(b);
    if (m && modelRef.current && !modelRef.current.value) modelRef.current.value = m;
  }, []);
  const { state, pending, errors, formProps, sent } = usePublicForm(submitFindVehicle);
  const thisYear = new Date().getFullYear();

  if (state.ok && !state.errors) {
    const budget = sent("budgetMax").replace(/[,\s]/g, "");
    return (
      <SuccessPanel
        text={tf("success")}
        waMessage={tf("wa", {
          vehicle: `${sent("brand")} ${sent("model")}`.trim(),
          years: [sent("yearFrom"), sent("yearTo")].filter(Boolean).join(" – ") || "–",
          budget: budget ? formatNumber(Number(budget)) : "–",
          name: sent("name"),
        })}
        onAnother={() => location.reload()}
      />
    );
  }

  const modelOptions = models[brand] ?? [];

  return (
    <form {...formProps} className="rounded-2xl border border-line bg-panel p-5 sm:p-8">
      <FormError state={state} hasFieldErrors={Object.keys(errors).length > 0} />
      <input type="hidden" name="locale" value={locale} />

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="eyebrow mb-4">{tf("vehicleSection")}</legend>
        <FormField label={t("brand")} htmlFor="fv-brand" required error={errors.brand}>
          <input id="fv-brand" name="brand" list="fv-brands" autoComplete="off" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Toyota" {...field(errors.brand)} />
          <datalist id="fv-brands">
            {brands.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
        </FormField>
        <FormField label={t("model")} htmlFor="fv-model" optional error={errors.model}>
          <input ref={modelRef} id="fv-model" name="model" list="fv-models" autoComplete="off" placeholder="Vezel" {...field(errors.model)} />
          <datalist id="fv-models">
            {modelOptions.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </FormField>
        <FormField label={t("yearFrom")} htmlFor="fv-yearFrom" optional error={errors.yearFrom}>
          <input id="fv-yearFrom" name="yearFrom" inputMode="numeric" placeholder={String(thisYear - 6)} {...field(errors.yearFrom)} />
        </FormField>
        <FormField label={t("yearTo")} htmlFor="fv-yearTo" optional error={errors.yearTo}>
          <input id="fv-yearTo" name="yearTo" inputMode="numeric" placeholder={String(thisYear)} {...field(errors.yearTo)} />
        </FormField>
        <FormField label={t("budgetMin")} htmlFor="fv-budgetMin" optional error={errors.budgetMin}>
          <input id="fv-budgetMin" name="budgetMin" inputMode="numeric" placeholder="5,000,000" {...field(errors.budgetMin)} />
        </FormField>
        <FormField label={t("budgetMax")} htmlFor="fv-budgetMax" required error={errors.budgetMax}>
          <input id="fv-budgetMax" name="budgetMax" inputMode="numeric" placeholder="9,000,000" {...field(errors.budgetMax)} />
        </FormField>
        <FormField label={t("fuel")} htmlFor="fv-fuel" optional>
          <select id="fv-fuel" name="fuel" defaultValue="" className="field">
            <option value="">{t("anyFuel")}</option>
            {FUELS.map((f) => (
              <option key={f} value={f}>{tv(`fuel.${f}`)}</option>
            ))}
          </select>
        </FormField>
        <FormField label={t("colour")} htmlFor="fv-colour" optional error={errors.colour}>
          <input id="fv-colour" name="colour" placeholder={t("colourPlaceholder")} {...field(errors.colour)} />
        </FormField>
        <FormField label={t("notes")} htmlFor="fv-notes" optional error={errors.notes} className="sm:col-span-2">
          <textarea id="fv-notes" name="notes" rows={3} placeholder={tf("notesPlaceholder")} {...field(errors.notes)} />
        </FormField>
      </fieldset>

      <fieldset className="mt-8 grid gap-5 border-t border-line pt-6 sm:grid-cols-2">
        <legend className="eyebrow mb-4 pt-6">{t("contactSection")}</legend>
        <FormField label={t("name")} htmlFor="fv-name" required error={errors.name}>
          <input id="fv-name" name="name" autoComplete="name" {...field(errors.name)} />
        </FormField>
        <FormField label={t("phone")} htmlFor="fv-phone" required error={errors.phone} hint={t("phoneHint")}>
          <input id="fv-phone" name="phone" type="tel" autoComplete="tel" placeholder="077 123 4567" {...field(errors.phone)} />
        </FormField>
      </fieldset>

      <div className="mt-6">
        <FormGuard resetKey={state} />
      </div>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PrivacyNote />
        <SubmitButton pending={pending} label={tf("submit")} />
      </div>
    </form>
  );
}
