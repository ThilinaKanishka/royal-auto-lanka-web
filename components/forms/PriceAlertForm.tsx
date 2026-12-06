"use client";

import { useLocale, useTranslations } from "next-intl";
import { subscribePriceAlert } from "@/app/actions/alerts";
import { usePublicForm } from "./usePublicForm";
import FormGuard from "./FormGuard";
import { FormError, PrivacyNote } from "./FormBits";
import { Check, Mail } from "@/components/ui/icons";

/** "Email me if the price drops" on a vehicle page (double opt-in). */
export default function PriceAlertForm({ vehicleId }: { vehicleId: string }) {
  const t = useTranslations("alerts");
  const tf = useTranslations("forms");
  const locale = useLocale();
  const { state, pending, errors, formProps } = usePublicForm(subscribePriceAlert);

  return (
    <div className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
      <p className="flex items-center gap-2 font-display text-lg text-cream">
        <Mail className="text-gold" /> {t("heading")}
      </p>
      {state.ok && !state.errors ? (
        <p role="status" className="mt-3 flex gap-2 text-sm text-emerald-200">
          <Check className="mt-0.5 shrink-0" /> {t("checkEmail")}
        </p>
      ) : (
        <form {...formProps} className="mt-3">
          <p className="mb-3 text-sm text-mist">{t("intro")}</p>
          <FormError state={state} hasFieldErrors={false} />
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="vehicleId" value={vehicleId} />
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="alert-email" className="sr-only">{tf("email")}</label>
            <input
              id="alert-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder={t("placeholder")}
              className="field flex-1"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "alert-email-error" : undefined}
            />
            <button type="submit" disabled={pending} className="btn btn-ghost min-h-[2.9rem] disabled:opacity-60">
              <span className="btn-label">{pending ? tf("sending") : t("subscribe")}</span>
            </button>
          </div>
          {errors.email && <p id="alert-email-error" className="mt-1.5 text-sm text-red-300">{tf(`errors.${errors.email}`)}</p>}
          <div className="mt-3">
            <FormGuard resetKey={state} />
          </div>
          <div className="mt-3">
            <PrivacyNote />
          </div>
        </form>
      )}
    </div>
  );
}
