"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Check, Cross } from "@/components/ui/icons";

type Cell = { kind: "yes" | "no" | "text"; text: string } | null;
export type GridSection = { key: string; label: string; rows: { id: string; label: string; cells: Cell[] }[] };

const cellKey = (c: Cell) => (c ? `${c.kind}:${c.text}` : "");

export default function GradeGrid({
  grades: allGrades,
  sections: allSections,
  modelName,
}: {
  grades: { id: string; name: string; image: string | null }[];
  sections: GridSection[];
  modelName: string;
}) {
  const t = useTranslations("tools.grade");
  const [onlyDiff, setOnlyDiff] = useState(false);
  // Brand → Model → Generation → Grade: choose which grades to compare
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const visible = allGrades.map((g, i) => ({ g, i })).filter(({ g }) => !hidden.has(g.id));
  const grades = visible.map((v) => v.g);

  const shown = useMemo(
    () =>
      allSections
        .map((s) => {
          const rows = s.rows.map((r) => ({ ...r, cells: visible.map((v) => r.cells[v.i]) }));
          return { ...s, rows: onlyDiff ? rows.filter((r) => new Set(r.cells.map(cellKey)).size > 1) : rows };
        })
        .filter((s) => s.rows.length > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `visible` is derived from hidden
    [allSections, onlyDiff, hidden],
  );

  const toggle = (id: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (next.has(id)) next.delete(id);
      else if (allGrades.length - next.size > 1) next.add(id); // keep at least one
      return next;
    });

  const firstCol = "sticky left-0 z-10 w-36 min-w-36 bg-ink sm:w-60 sm:min-w-60";

  return (
    <div>
      {allGrades.length > 2 && (
        <fieldset className="mb-5">
          <legend className="mb-2 text-xs text-mist">{t("chooseGrades")}</legend>
          <div className="flex flex-wrap gap-2">
            {allGrades.map((g) => {
              const on = !hidden.has(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(g.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${on ? "border-gold bg-gold/15 text-gold-light" : "border-line text-cream/60 hover:text-cream"}`}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <label className="mb-6 inline-flex cursor-pointer items-center gap-3 rounded-full border border-line px-4 py-2.5">
        <span className="relative inline-flex">
          <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="peer sr-only" />
          <span className="h-6 w-11 rounded-full bg-cream/15 transition-colors peer-checked:bg-gold peer-focus-visible:outline-2 peer-focus-visible:outline-gold-light" />
          <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-cream transition-transform peer-checked:translate-x-5" />
        </span>
        <span className="text-sm">{t("onlyDifferences")}</span>
      </label>

      <div className="overflow-x-auto rounded-2xl border border-line" data-lenis-prevent>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className={`${firstCol} border-b border-line p-3 text-left align-bottom font-normal text-mist sm:p-4`}>
                {modelName}
              </th>
              {grades.map((g) => (
                <th key={g.id} scope="col" className="min-w-40 border-b border-l border-line p-3 text-left align-bottom sm:min-w-52 sm:p-4">
                  <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-xl bg-panel">
                    {g.image && <Image src={g.image} alt={t("photoAlt", { model: modelName, grade: g.name })} fill sizes="220px" className="object-cover" />}
                  </div>
                  <span className="font-display text-lg text-cream">{g.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          {shown.map((s) => (
            <tbody key={s.key}>
              <tr>
                <th colSpan={grades.length + 1} scope="colgroup" className="bg-panel p-0 text-left">
                  <span className={`${firstCol} block bg-panel px-3 py-3 text-xs font-semibold tracking-[0.2em] text-gold uppercase sm:px-4`}>{s.label}</span>
                </th>
              </tr>
              {s.rows.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <th scope="row" className={`${firstCol} p-3 text-left font-normal text-cream/80 sm:p-4`}>{r.label}</th>
                  {r.cells.map((c, i) => (
                    <td key={grades[i].id} className="border-l border-line p-3 sm:p-4">
                      {!c ? (
                        <span className="text-mist">–</span>
                      ) : c.kind === "yes" ? (
                        <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-emerald-500/15 text-emerald-300">
                          <Check width={16} height={16} />
                          <span className="sr-only">{t("yes")}</span>
                        </span>
                      ) : c.kind === "no" ? (
                        <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-red-500/10 text-red-300/80">
                          <Cross width={16} height={16} />
                          <span className="sr-only">{t("no")}</span>
                        </span>
                      ) : (
                        <span className="text-cream">{c.text}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      {shown.length === 0 && <p className="mt-6 text-center text-mist">{t("noDifferences")}</p>}
    </div>
  );
}
