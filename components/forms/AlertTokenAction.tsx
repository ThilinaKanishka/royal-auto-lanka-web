"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { confirmPriceAlert, unsubscribePriceAlert } from "@/app/actions/alerts";
import { Check } from "@/components/ui/icons";

/**
 * Confirm / unsubscribe pages: the change only happens when the button is
 * pressed, so email security scanners that open links don't trigger it.
 */
export default function AlertTokenAction({ token, mode }: { token: string; mode: "confirm" | "unsubscribe" }) {
  const t = useTranslations(`alerts.${mode}`);
  const [result, setResult] = useState<"ok" | "invalid" | null>(null);
  const [pending, start] = useTransition();

  if (result === "ok") {
    return (
      <div role="status" className="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-6">
        <p className="flex gap-2 text-emerald-100">
          <Check className="mt-0.5 shrink-0" /> {t("done")}
        </p>
        <Link href="/inventory" className="btn btn-ghost mt-6">
          <span className="btn-label">{t("browse")}</span>
        </Link>
      </div>
    );
  }
  return (
    <div>
      {result === "invalid" && <p role="alert" className="mb-4 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">{t("invalid")}</p>}
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setResult(mode === "confirm" ? await confirmPriceAlert(token) : await unsubscribePriceAlert(token)))}
        className={`btn min-h-13 ${mode === "confirm" ? "btn-gold" : "btn-ghost"} disabled:opacity-60`}
      >
        <span className="btn-label">{pending ? "…" : t("button")}</span>
      </button>
    </div>
  );
}
