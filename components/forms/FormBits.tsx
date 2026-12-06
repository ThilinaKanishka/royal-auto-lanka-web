"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/config/site";
import type { FormErrorCode, PublicFormState } from "@/lib/requests";
import { Check, Info, WhatsApp } from "@/components/ui/icons";

/** Label, control, hint and (translated) error for a public form field. */
export function FormField({
  label,
  htmlFor,
  required,
  optional,
  error,
  hint,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  error?: FormErrorCode;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("forms");
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm text-cream/85">
        {label}
        {required && <span className="text-gold"> *</span>}
        {optional && <span className="text-xs text-mist"> ({t("optional")})</span>}
      </label>
      {children}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} className="mt-1.5 text-sm text-red-300">
          {t(`errors.${error}`)}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-mist">{hint}</p>
      ) : null}
    </div>
  );
}

/** Problems with the whole form (spam check, server, too many requests …). */
export function FormError({ state, hasFieldErrors }: { state: PublicFormState; hasFieldErrors: boolean }) {
  const t = useTranslations("forms.formErrors");
  const key = state.error ?? (hasFieldErrors ? "fix" : null);
  if (!key) return null;
  return (
    <p role="alert" className="mb-5 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">
      {t(key)}
    </p>
  );
}

/** "By sending this form you agree to our Privacy Policy." */
export function PrivacyNote() {
  const t = useTranslations("forms");
  return (
    <p className="text-xs text-mist">
      {t.rich("privacy", {
        link: (chunks) => (
          <Link href="/privacy" className="text-gold underline-offset-4 hover:underline">
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}

export function SubmitButton({ pending, label }: { pending: boolean; label: string }) {
  const t = useTranslations("forms");
  return (
    <button type="submit" disabled={pending} className="btn btn-gold min-h-13 w-full disabled:opacity-60 sm:w-auto sm:min-w-56">
      <span className="btn-label">{pending ? t("sending") : label}</span>
    </button>
  );
}

/** Shown after a form was sent: thank you + a pre-filled WhatsApp message. */
export function SuccessPanel({
  title,
  text,
  waMessage,
  children,
  onAnother,
}: {
  title?: string;
  text: string;
  waMessage: string;
  children?: React.ReactNode;
  onAnother?: () => void;
}) {
  const t = useTranslations("forms.success");
  return (
    <div role="status" className="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-6 sm:p-8">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-500/20 text-emerald-200">
        <Check width={24} height={24} />
      </span>
      <h2 className="mt-5 font-display text-2xl text-cream sm:text-3xl">{title ?? t("title")}</h2>
      <p className="mt-3 max-w-xl text-cream/80">{text}</p>
      {children}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <a href={whatsappLink(waMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
          <WhatsApp width={20} height={20} />
          <span className="btn-label">{t("whatsapp")}</span>
        </a>
        {onAnother && (
          <button type="button" onClick={onAnother} className="btn btn-ghost">
            <span className="btn-label">{t("another")}</span>
          </button>
        )}
      </div>
      <p className="mt-4 flex gap-2 text-xs text-mist">
        <Info width={16} height={16} className="mt-px shrink-0" />
        {t("whatsappHint")}
      </p>
    </div>
  );
}
