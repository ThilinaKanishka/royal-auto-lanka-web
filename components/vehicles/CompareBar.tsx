"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useCompareList } from "@/lib/local-list";
import { Close, Compare } from "@/components/ui/icons";

/** Floating bar once vehicles are ticked for comparison. */
export default function CompareBar() {
  const t = useTranslations("tools.compare");
  const pathname = usePathname();
  const { list, clear } = useCompareList();
  if (list.length === 0 || pathname.startsWith("/tools/vehicle-comparison")) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-6.5rem)] items-center gap-2 rounded-full border border-gold/40 bg-ink/95 p-1.5 pl-4 shadow-2xl backdrop-blur sm:bottom-6 sm:left-6">
      <Compare className="shrink-0 text-gold" />
      <span className="truncate text-sm">{t("selected", { count: list.length })}</span>
      <Link href={`/tools/vehicle-comparison?vehicles=${list.join(",")}`} className={`btn btn-gold min-h-10 px-4 py-2 ${list.length < 2 ? "pointer-events-none opacity-50" : ""}`} aria-disabled={list.length < 2}>
        <span className="btn-label">{t("compareNow")}</span>
      </Link>
      <button type="button" onClick={clear} aria-label={t("clear")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-cream/70 hover:text-cream">
        <Close width={18} height={18} />
      </button>
    </div>
  );
}
