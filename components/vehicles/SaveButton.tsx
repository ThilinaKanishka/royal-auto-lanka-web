"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useSavedList } from "@/lib/local-list";
import { Heart } from "@/components/ui/icons";

/** Heart button: saves the vehicle in this browser (see /saved). */
export default function SaveButton({ slug, variant = "card" }: { slug: string; variant?: "card" | "page" }) {
  const t = useTranslations("saved");
  const saved = useSavedList();
  const [full, setFull] = useState(false);
  const on = saved.has(slug);
  const label = on ? t("unsave") : t("save");

  const click = () => {
    const ok = saved.toggle(slug);
    setFull(!ok);
    if (!ok) setTimeout(() => setFull(false), 2500);
  };

  if (variant === "page") {
    return (
      <span className="relative">
        <button
          type="button"
          aria-pressed={on}
          onClick={click}
          className={`btn min-h-12 w-full ${on ? "border border-gold bg-gold/15 text-gold-light" : "btn-ghost"}`}
        >
          <Heart filled={on} className={on ? "text-gold" : ""} />
          <span className="btn-label">{on ? t("savedLabel") : t("save")}</span>
        </button>
        {full && <span role="status" className="mt-1 block text-xs text-gold-light">{t("full")}</span>}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-pressed={on}
        aria-label={label}
        title={full ? t("full") : label}
        onClick={click}
        className={`grid h-9 w-9 place-items-center rounded-full border backdrop-blur transition-colors ${
          on ? "border-gold bg-gold text-ink" : "border-cream/25 bg-ink/60 text-cream hover:border-gold"
        }`}
      >
        <Heart filled={on} width={17} height={17} />
      </button>
    </>
  );
}
