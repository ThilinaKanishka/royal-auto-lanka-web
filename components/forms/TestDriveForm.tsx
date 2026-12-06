"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { bookTestDrive, getFreeSlots } from "@/app/actions/forms";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { formatDate, formatTime } from "@/lib/format";
import { bookableDates, type TestDriveSettings } from "@/lib/test-drive";
import { usePublicForm } from "./usePublicForm";
import FormGuard from "./FormGuard";
import { FormError, FormField, PrivacyNote, SubmitButton, SuccessPanel } from "./FormBits";

const field = (error?: string) => ({ className: "field", "aria-invalid": error ? true : undefined });

/** Shown on a vehicle page after "Book a Test Drive" is pressed (client only). */
export default function TestDriveForm({ vehicleId, vehicleName, settings }: { vehicleId: string; vehicleName: string; settings: TestDriveSettings }) {
  const t = useTranslations("forms");
  const td = useTranslations("testDrive");
  const locale = useLocale() as AppLocale;
  const dates = useMemo(() => bookableDates(settings), [settings]);
  const [date, setDate] = useState(dates[0] ?? "");
  const [slots, setSlots] = useState<{ date: string; times: string[] } | null>(null);
  const [time, setTime] = useState("");
  const [loading, startLoading] = useTransition();
  const { state, pending, errors, formProps, sent } = usePublicForm(bookTestDrive);

  // Load the free times whenever the date changes (and after "slot taken")
  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    startLoading(async () => {
      const times = await getFreeSlots(date);
      if (!cancelled) setSlots({ date, times });
    });
    return () => {
      cancelled = true;
    };
  }, [date, state.error]);

  const times = slots?.date === date ? slots.times : [];
  const chosen = times.includes(time) ? time : "";

  if (state.ok && state.token) {
    const when = `${formatDate(sent("date"), locale)} · ${formatTime(sent("time"), locale)}`;
    const statusPath = `/test-drive/${state.token}`;
    const statusUrl = `${location.origin}/${locale}${statusPath}`;
    return (
      <SuccessPanel title={td("successTitle")} text={td("success", { vehicle: vehicleName, when })} waMessage={td("wa", { vehicle: vehicleName, when, name: sent("name"), url: statusUrl })}>
        <p className="mt-4 text-sm text-cream/80">
          {td("statusLinkText")}{" "}
          <Link href={statusPath} className="break-all text-gold underline underline-offset-4">
            {statusUrl}
          </Link>
        </p>
      </SuccessPanel>
    );
  }

  if (dates.length === 0) return <p className="rounded-2xl border border-line bg-panel p-5 text-cream/80">{td("noDates")}</p>;

  return (
    <form {...formProps} className="rounded-2xl border border-line bg-panel p-5 sm:p-7">
      <FormError state={state} hasFieldErrors={Object.keys(errors).length > 0} />
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="vehicleId" value={vehicleId} />
      <input type="hidden" name="time" value={chosen} />

      <div className="grid gap-5">
        <FormField label={td("date")} htmlFor="td-date" required error={errors.date}>
          <select id="td-date" name="date" value={date} onChange={(e) => setDate(e.target.value)} {...field(errors.date)}>
            {dates.map((d) => (
              <option key={d} value={d}>{formatDate(d, locale, "full")}</option>
            ))}
          </select>
        </FormField>

        <fieldset>
          <legend className="mb-1.5 block text-sm text-cream/85">
            {td("time")}
            <span className="text-gold"> *</span>
          </legend>
          {loading && !times.length ? (
            <p className="text-sm text-mist">{td("loadingSlots")}</p>
          ) : times.length === 0 ? (
            <p className="text-sm text-mist">{td("noSlots")}</p>
          ) : (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={td("time")}>
              {times.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={chosen === s}
                  onClick={() => setTime(s)}
                  className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${
                    chosen === s ? "border-gold bg-gold text-ink" : "border-line text-cream/85 hover:border-gold"
                  }`}
                >
                  {formatTime(s, locale)}
                </button>
              ))}
            </div>
          )}
          {errors.time && <p className="mt-1.5 text-sm text-red-300">{t(`errors.${errors.time}`)}</p>}
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label={t("name")} htmlFor="td-name" required error={errors.name}>
            <input id="td-name" name="name" autoComplete="name" {...field(errors.name)} />
          </FormField>
          <FormField label={t("phone")} htmlFor="td-phone" required error={errors.phone} hint={t("phoneHint")}>
            <input id="td-phone" name="phone" type="tel" autoComplete="tel" placeholder="077 123 4567" {...field(errors.phone)} />
          </FormField>
          <FormField label={t("email")} htmlFor="td-email" optional error={errors.email} hint={td("emailHint")} className="sm:col-span-2">
            <input id="td-email" name="email" type="email" autoComplete="email" {...field(errors.email)} />
          </FormField>
          <FormField label={t("notes")} htmlFor="td-notes" optional error={errors.notes} className="sm:col-span-2">
            <textarea id="td-notes" name="notes" rows={2} {...field(errors.notes)} />
          </FormField>
        </div>
      </div>

      <div className="mt-5">
        <FormGuard resetKey={state} />
      </div>
      <p className="mt-5 text-xs text-mist">{td("pendingNote")}</p>
      <div className="mt-4 flex flex-col gap-4">
        <SubmitButton pending={pending} label={td("submit")} />
        <PrivacyNote />
      </div>
    </form>
  );
}
