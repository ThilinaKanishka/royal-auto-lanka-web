"use client";

import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { submitAuctionTranslation } from "@/app/actions/forms";
import { MAX_PHOTOS } from "@/lib/requests";
import { usePublicForm } from "./usePublicForm";
import FormGuard from "./FormGuard";
import PhotoPicker from "./PhotoPicker";
import { FormError, FormField, PrivacyNote, SubmitButton, SuccessPanel } from "./FormBits";

const field = (error?: string) => ({ className: "field", "aria-invalid": error ? true : undefined });

export default function AuctionTranslationForm() {
  const t = useTranslations("forms");
  const ta = useTranslations("tools.auction");
  const locale = useLocale();
  const photos = useRef<File[]>([]);
  const { state, pending, errors, formProps, sent } = usePublicForm(submitAuctionTranslation, (fd) => {
    for (const f of photos.current) fd.append("photos", f);
  });

  if (state.ok && !state.errors) {
    return <SuccessPanel text={ta("success")} waMessage={ta("wa", { lot: sent("lotNumber") || "–", name: sent("name") })} onAnother={() => location.reload()} />;
  }

  return (
    <form {...formProps} className="rounded-2xl border border-line bg-panel p-5 sm:p-8">
      <FormError state={state} hasFieldErrors={Object.keys(errors).length > 0} />
      <input type="hidden" name="locale" value={locale} />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={ta("sheetPhotos")} htmlFor="at-photos" required error={errors.photos} className="sm:col-span-2">
          <PhotoPicker id="at-photos" max={MAX_PHOTOS.auction_translation} error={errors.photos} onChange={(f) => (photos.current = f)} />
        </FormField>
        <FormField label={ta("lotNumber")} htmlFor="at-lot" optional error={errors.lotNumber}>
          <input id="at-lot" name="lotNumber" autoComplete="off" {...field(errors.lotNumber)} />
        </FormField>
        <div className="hidden sm:block" />
        <FormField label={t("name")} htmlFor="at-name" required error={errors.name}>
          <input id="at-name" name="name" autoComplete="name" {...field(errors.name)} />
        </FormField>
        <FormField label={t("phone")} htmlFor="at-phone" required error={errors.phone} hint={t("phoneHint")}>
          <input id="at-phone" name="phone" type="tel" autoComplete="tel" placeholder="077 123 4567" {...field(errors.phone)} />
        </FormField>
        <FormField label={t("message")} htmlFor="at-message" optional error={errors.message} className="sm:col-span-2">
          <textarea id="at-message" name="message" rows={3} placeholder={ta("messagePlaceholder")} {...field(errors.message)} />
        </FormField>
      </div>
      <div className="mt-6">
        <FormGuard resetKey={state} />
      </div>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PrivacyNote />
        <SubmitButton pending={pending} label={ta("submit")} />
      </div>
    </form>
  );
}
