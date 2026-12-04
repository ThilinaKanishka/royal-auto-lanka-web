"use client";

import { useTransition } from "react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { localeLabels, routing, type AppLocale } from "@/i18n/routing";

/**
 * EN | සිං | தமிழ் — switches language but stays on the same page.
 * next-intl stores the choice in the NEXT_LOCALE cookie so it is remembered.
 */
export default function LanguageSwitcher({ className = "", onSwitch }: { className?: string; onSwitch?: () => void }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [isPending, startTransition] = useTransition();

  const switchTo = (next: AppLocale) => {
    if (next === locale) return;
    onSwitch?.();
    startTransition(() => {
      router.replace(
        // @ts-expect-error -- params of the current dynamic route are always valid for it
        { pathname, params },
        { locale: next, scroll: false },
      );
    });
  };

  return (
    <div
      role="group"
      aria-label={t("language")}
      className={`flex items-center text-[0.8rem] ${isPending ? "opacity-60" : ""} ${className}`}
    >
      {routing.locales.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span className="mx-1.5 h-3 w-px bg-cream/25" aria-hidden />}
          <button
            type="button"
            lang={l}
            onClick={() => switchTo(l)}
            aria-current={l === locale ? "true" : undefined}
            title={localeLabels[l].name}
            className={`rounded px-1.5 py-1 transition-colors duration-500 ${
              l === locale ? "text-gold" : "text-cream/65 hover:text-cream"
            } ${l === "si" ? "font-[family-name:var(--font-sans-si)]" : ""} ${
              l === "ta" ? "font-[family-name:var(--font-sans-ta)]" : ""
            }`}
          >
            {localeLabels[l].short}
          </button>
        </span>
      ))}
    </div>
  );
}
