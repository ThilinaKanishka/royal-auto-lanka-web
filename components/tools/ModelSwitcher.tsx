"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { logToolSearch } from "@/app/actions/tools";

/** Jump to another model's grade comparison. Also records the model viewed. */
export default function ModelSwitcher({ current, models, logTerm }: { current: string; models: { slug: string; name: string }[]; logTerm: string }) {
  const t = useTranslations("tools.grade");
  const router = useRouter();

  useEffect(() => {
    logToolSearch("grade_comparison", logTerm);
  }, [logTerm]);

  if (models.length < 2) return null;
  return (
    <label className="mb-8 block max-w-sm">
      <span className="mb-2 block text-xs text-mist">{t("switchModel")}</span>
      <select value={current} onChange={(e) => router.push(`/tools/grade-comparison/${e.target.value}`)} className="field">
        {models.map((m) => (
          <option key={m.slug} value={m.slug}>{m.name}</option>
        ))}
      </select>
    </label>
  );
}
