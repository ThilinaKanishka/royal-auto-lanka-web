"use client";

import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { submitSellVehicle } from "@/app/actions/forms";
import { MAX_PHOTOS, VEHICLE_CONDITIONS } from "@/lib/requests";
import { formatNumber } from "@/lib/vehicles";
import { usePublicForm } from "./usePublicForm";
import FormGuard from "./FormGuard";
import PhotoPicker from "./PhotoPicker";
import { FormError, FormField, PrivacyNote, SubmitButton, SuccessPanel } from "./FormBits";

const field = (error?: string) => ({ className: "field", "aria-invalid": error ? true : undefined });

export default function SellVehicleForm({ brands }: { brands: string[] }) {
  const t = useTranslations("forms");
  const ts = useTranslations("sell");
  const locale = useLocale();
  const photos = useRef<File[]>([]);
  const { state, pending, errors, formProps, sent } = usePublicForm(submitSellVehicle, (fd) => {
    for (const f of photos.current) fd.append("photos", f);
  });

  if (state.ok && !state.errors) {
    const price = sent("expectedPrice").replace(/[,\s]/g, "");
    return (
      <SuccessPanel
        text={ts("success")}
        waMessage={ts("wa", {
          vehicle: `${sent("year")} ${sent("brand")} ${sent("model")}`,
          registration: sent("registration").toUpperCase(),
          mileage: formatNumber(Number(sent("mileage").replace(/[,\s]/g, "")) || 0),
          price: price ? formatNumber(Number(price)) : "–",
          name: sent("name"),
        })}
        onAnother={() => location.reload()}
      />
    );
  }

  return (
    <form {...formProps} className="rounded-2xl border border-line bg-panel p-5 sm:p-8">
      <FormError state={state} hasFieldErrors={Object.keys(errors).length > 0} />
      <input type="hidden" name="locale" value={locale} />

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="eyebrow mb-4">{ts("vehicleSection")}</legend>
        <FormField label={t("brand")} htmlFor="sv-brand" required error={errors.brand}>
          <input id="sv-brand" name="brand" list="sv-brands" autoComplete="off" placeholder="Toyota" {...field(errors.brand)} />
          <datalist id="sv-brands">
            {brands.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
        </FormField>
        <FormField label={t("model")} htmlFor="sv-model" required error={errors.model}>
          <input id="sv-model" name="model" placeholder="Axio" {...field(errors.model)} />
        </FormField>
        <FormField label={t("year")} htmlFor="sv-year" required error={errors.year}>
          <input id="sv-year" name="year" inputMode="numeric" placeholder="2016" {...field(errors.year)} />
        </FormField>
        <FormField label={t("mileage")} htmlFor="sv-mileage" required error={errors.mileage}>
          <input id="sv-mileage" name="mileage" inputMode="numeric" placeholder="85,000" {...field(errors.mileage)} />
        </FormField>
        <FormField label={t("registration")} htmlFor="sv-registration" required error={errors.registration} hint={t("registrationHint")}>
          <input id="sv-registration" name="registration" autoCapitalize="characters" placeholder="CAR-1234" {...field(errors.registration)} />
        </FormField>
        <FormField label={t("condition")} htmlFor="sv-condition" required error={errors.condition}>
          <select id="sv-condition" name="condition" defaultValue="" {...field(errors.condition)}>
            <option value="" disabled>{t("choose")}</option>
            {VEHICLE_CONDITIONS.map((c) => (
              <option key={c} value={c}>{t(`conditions.${c}`)}</option>
            ))}
          </select>
        </FormField>
        <FormField label={t("expectedPrice")} htmlFor="sv-price" required error={errors.expectedPrice}>
          <input id="sv-price" name="expectedPrice" inputMode="numeric" placeholder="6,500,000" {...field(errors.expectedPrice)} />
        </FormField>
        <FormField label={t("notes")} htmlFor="sv-notes" optional error={errors.notes} className="sm:col-span-2">
          <textarea id="sv-notes" name="notes" rows={3} placeholder={ts("notesPlaceholder")} {...field(errors.notes)} />
        </FormField>
        <FormField label={t("photos")} htmlFor="sv-photos" optional error={errors.photos} className="sm:col-span-2">
          <PhotoPicker id="sv-photos" max={MAX_PHOTOS.sell_vehicle} error={errors.photos} onChange={(f) => (photos.current = f)} />
        </FormField>
      </fieldset>

      <fieldset className="mt-8 grid gap-5 border-t border-line pt-6 sm:grid-cols-2">
        <legend className="eyebrow mb-4 pt-6">{t("contactSection")}</legend>
        <FormField label={t("name")} htmlFor="sv-name" required error={errors.name}>
          <input id="sv-name" name="name" autoComplete="name" {...field(errors.name)} />
        </FormField>
        <FormField label={t("phone")} htmlFor="sv-phone" required error={errors.phone} hint={t("phoneHint")}>
          <input id="sv-phone" name="phone" type="tel" autoComplete="tel" placeholder="077 123 4567" {...field(errors.phone)} />
        </FormField>
      </fieldset>

      <div className="mt-6">
        <FormGuard resetKey={state} />
      </div>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PrivacyNote />
        <SubmitButton pending={pending} label={ts("submit")} />
      </div>
    </form>
  );
}
