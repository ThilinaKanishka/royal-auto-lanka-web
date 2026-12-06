"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { logToolSearch } from "@/app/actions/tools";
import type { PickerBrand } from "@/lib/specs";

/**
 * Brand → Model → Generation, then opens that generation's grade comparison.
 * With `current`, it starts on that generation and records the visit.
 */
export default function GenerationPicker({ brands, current, logTerm }: { brands: PickerBrand[]; current?: string; logTerm?: string }) {
  const t = useTranslations("tools.specs.picker");
  const router = useRouter();
  const start = (() => {
    for (const b of brands) for (const m of b.models) if (m.generations.some((g) => g.slug === current)) return { brand: b.slug, model: m.slug };
    return { brand: "", model: "" };
  })();
  const [brand, setBrand] = useState(start.brand);
  const [model, setModel] = useState(start.model);

  useEffect(() => {
    if (logTerm) logToolSearch("grade_comparison", logTerm);
  }, [logTerm]);

  const b = brands.find((x) => x.slug === brand);
  const m = b?.models.find((x) => x.slug === model);
  const open = (slug: string) => slug && slug !== current && router.push(`/tools/grade-comparison/${slug}`);

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="block">
        <span className="mb-2 block text-xs text-mist">{t("brand")}</span>
        <select
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            const only = brands.find((x) => x.slug === e.target.value)?.models;
            setModel(only?.length === 1 ? only[0].slug : "");
          }}
          className="field"
        >
          <option value="">{t("chooseBrand")}</option>
          {brands.map((x) => (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-2 block text-xs text-mist">{t("model")}</span>
        <select value={model} onChange={(e) => setModel(e.target.value)} disabled={!b} className="field disabled:opacity-50">
          <option value="">{t("chooseModel")}</option>
          {b?.models.map((x) => (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-2 block text-xs text-mist">{t("generation")}</span>
        <select value={m?.generations.some((g) => g.slug === current) ? current : ""} onChange={(e) => open(e.target.value)} disabled={!m} className="field disabled:opacity-50">
          <option value="">{t("chooseGeneration")}</option>
          {m?.generations.map((g) => (
            <option key={g.slug} value={g.slug}>
              {g.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
