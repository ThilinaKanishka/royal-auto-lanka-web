"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useCompareList } from "@/lib/local-list";
import { Check, Compare } from "@/components/ui/icons";
import SaveButton from "./SaveButton";

/** Buttons over a vehicle card's photo: "Save" (heart) and "Compare". */
export default function CardActions({ slug }: { slug: string }) {
  const t = useTranslations("tools.compare");
  const compare = useCompareList();
  const [full, setFull] = useState(false);
  const on = compare.has(slug);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 aspect-[16/10]">
      <div className="pointer-events-auto absolute right-3 bottom-3 flex items-center gap-2">
        <SaveButton slug={slug} />
        <button
          type="button"
          aria-pressed={on}
          onClick={() => {
            const ok = compare.toggle(slug);
            setFull(!ok);
            if (!ok) setTimeout(() => setFull(false), 2500);
          }}
          className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs backdrop-blur transition-colors ${
            on ? "border-gold bg-gold text-ink" : "border-cream/25 bg-ink/60 text-cream hover:border-gold"
          }`}
        >
          {on ? <Check width={15} height={15} /> : <Compare width={15} height={15} />}
          {t("compare")}
        </button>
      </div>
      {full && (
        <p role="status" className="pointer-events-auto absolute right-3 bottom-14 rounded-lg bg-ink/90 px-3 py-2 text-xs text-gold-light">
          {t("maxThree")}
        </p>
      )}
    </div>
  );
}
