"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { logToolSearch } from "@/app/actions/tools";
import { Check, Cross } from "@/components/ui/icons";
import { DRIVE_LABEL, type DriveType } from "@/lib/specs";

/**
 * One grade's value in a row. `byDrive` when the grade comes as 2WD and 4WD
 * and their values differ: the column's 2WD / 4WD switch picks one. `parts`
 * when a grade has other variants that differ ("1.5 2WD: 80 kW").
 */
export type CompareCell = {
  kind: "yes" | "no" | "text";
  text: string;
  parts?: { label: string; value: string }[];
  byDrive?: Partial<Record<DriveType, CompareCell>>;
} | null;
export type CompareSection = { key: string; label: string; rows: { id: string; label: string; cells: CompareCell[] }[] };
/** `drives`: the drive types the grade comes in, 2WD first. */
export type CompareGrade = { id: string; name: string; description: string; image: string | null; drives: DriveType[] };

const MIN = 2;
const MAX = 4;
/** Above this many grades, a search box helps to find one. */
const FILTER_FROM = 12;
const cellKey = (c: CompareCell) => (c ? `${c.kind}:${c.text}:${(c.parts ?? []).map((p) => `${p.label}=${p.value}`).join("|")}` : "");

/**
 * "Select grades to compare": a card per grade with a checkbox. Once two to
 * four are chosen, the side-by-side table appears below. A grade sold as 2WD
 * and 4WD gets a small switch in its column.
 */
export default function GradeCompare({ grades, sections, modelName }: { grades: CompareGrade[]; sections: CompareSection[]; modelName: string }) {
  const t = useTranslations("tools.grade");
  // Two grades or fewer: nothing to choose, compare them straight away
  const [chosen, setChosen] = useState<string[]>(() => (grades.length <= MIN ? grades.map((g) => g.id) : []));
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [query, setQuery] = useState("");
  // The drive shown for each grade that has both (2WD unless switched)
  const [drive, setDrive] = useState<Record<string, DriveType>>({});

  useEffect(() => {
    logToolSearch("grade_comparison", modelName);
  }, [modelName]);

  // Keep the visitor's order of grades the same as the maker's
  const cols = grades.map((g, i) => ({ g, i })).filter(({ g }) => chosen.includes(g.id));
  const full = chosen.length >= MAX;
  const ready = chosen.length >= Math.min(MIN, grades.length);

  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= MAX ? c : [...c, id]));

  // Every word typed must be in the name; chosen grades always stay visible
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const listed = words.length ? grades.filter((g) => chosen.includes(g.id) || words.every((w) => g.name.toLowerCase().includes(w))) : grades;

  const driveOf = (g: CompareGrade): DriveType => drive[g.id] ?? g.drives[0] ?? "2wd";
  const pick = (c: CompareCell, g: CompareGrade): CompareCell => (c?.byDrive ? (c.byDrive[driveOf(g)] ?? null) : c);

  const shown = sections
    .map((s) => {
      const rows = s.rows.map((r) => ({ ...r, cells: cols.map(({ g, i }) => pick(r.cells[i] ?? null, g)) }));
      return {
        ...s,
        rows: rows.filter((r) => r.cells.some(Boolean) && (!onlyDiff || new Set(r.cells.map(cellKey)).size > 1)),
      };
    })
    .filter((s) => s.rows.length > 0);

  const firstCol = "sticky left-0 w-28 min-w-28 sm:w-56 sm:min-w-56";

  return (
    <div className="space-y-8">
      <section aria-labelledby="choose-grades">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="choose-grades" className="font-display text-2xl text-cream sm:text-3xl">
              {t("selectHeading")}
            </h2>
            <p className="mt-1 text-sm text-mist">{t("selectHint")}</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-mist" role="status">
              {t("selected", { count: chosen.length, max: MAX })}
            </span>
            {chosen.length > 0 && grades.length > MIN && (
              <button type="button" onClick={() => setChosen([])} className="text-gold underline-offset-4 hover:underline">
                {t("clear")}
              </button>
            )}
          </div>
        </div>

        {grades.length > FILTER_FROM && (
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="w-full max-w-md">
              <span className="sr-only">{t("filterGrades")}</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("filterPlaceholder")}
                className="w-full rounded-full border border-line bg-panel px-4 py-2.5 text-sm text-cream placeholder:text-mist focus:border-gold focus:outline-none"
              />
            </label>
            <span className="text-sm text-mist" aria-live="polite">
              {t("gradesShown", { shown: listed.length, total: grades.length })}
            </span>
          </div>
        )}

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listed.map((g) => {
            const on = chosen.includes(g.id);
            const locked = !on && full;
            return (
              <li key={g.id}>
                <label
                  className={`flex h-full cursor-pointer gap-3 rounded-2xl border p-3 transition-colors ${
                    on ? "border-gold bg-gold/10" : locked ? "cursor-not-allowed border-line opacity-60" : "border-line bg-panel hover:border-gold/40"
                  }`}
                >
                  {g.image && (
                    <div className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl bg-ink sm:w-28">
                      <Image src={g.image} alt="" fill sizes="112px" className="object-cover" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-lg leading-tight text-cream">{g.name}</span>
                      <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(g.id)} className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-gold)]" />
                    </div>
                    {g.description && <p className="mt-1 text-sm text-cream/75">{g.description}</p>}
                    {g.drives.length > 0 && <p className="mt-1 text-xs text-mist">{g.drives.map((d) => DRIVE_LABEL[d]).join(" / ")}</p>}
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
        {listed.length === 0 && <p className="mt-3 text-sm text-mist">{t("noGradeMatch")}</p>}
        {full && grades.length > MAX && <p className="mt-3 text-sm text-mist">{t("maxReached", { max: MAX })}</p>}
      </section>

      {!ready ? (
        <p className="rounded-2xl border border-dashed border-line p-8 text-center text-mist">{t("pickMore", { min: MIN })}</p>
      ) : (
        <section aria-label={t("tableLabel", { model: modelName })}>
          <label className="mb-5 inline-flex cursor-pointer items-center gap-3 rounded-full border border-line px-4 py-2.5">
            <span className="relative inline-flex">
              <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="peer sr-only" />
              <span className="h-6 w-11 rounded-full bg-cream/15 transition-colors peer-checked:bg-gold peer-focus-visible:outline-2 peer-focus-visible:outline-gold-light" />
              <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-cream transition-transform peer-checked:translate-x-5" />
            </span>
            <span className="text-sm">{t("onlyDifferences")}</span>
          </label>

          {/* Scrolls inside itself so the grade header can stay on top */}
          <div className="max-h-[85vh] overflow-auto rounded-2xl border border-line" data-lenis-prevent>
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  <th scope="col" className={`${firstCol} top-0 z-30 border-b border-line bg-ink p-3 text-left align-bottom text-xs font-normal text-mist sm:p-4 sm:text-sm`}>
                    {modelName}
                  </th>
                  {cols.map(({ g }) => (
                    <th key={g.id} scope="col" className="sticky top-0 z-20 min-w-36 border-b border-l border-line bg-ink p-2.5 text-left align-bottom sm:min-w-52 sm:p-4">
                      {g.image && (
                        <div className="relative mb-2 aspect-[16/10] overflow-hidden rounded-lg bg-panel">
                          <Image src={g.image} alt={t("photoAlt", { model: modelName, grade: g.name })} fill sizes="(min-width: 640px) 240px, 150px" className="object-cover" />
                        </div>
                      )}
                      <span className="font-display text-base text-cream sm:text-lg">{g.name}</span>
                      {g.drives.length > 1 ? (
                        <DriveSwitch label={t("driveSwitch", { grade: g.name })} drives={g.drives} value={driveOf(g)} onChange={(d) => setDrive((x) => ({ ...x, [g.id]: d }))} />
                      ) : (
                        g.drives.length === 1 && <span className="mt-1.5 block text-xs font-normal text-mist">{DRIVE_LABEL[g.drives[0]]}</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              {shown.map((s) => (
                <tbody key={s.key}>
                  <tr>
                    <th colSpan={cols.length + 1} scope="colgroup" className="border-b border-line bg-panel p-0 text-left">
                      <span className="sticky left-0 z-10 inline-block bg-panel px-3 py-3 text-xs font-semibold tracking-[0.2em] whitespace-nowrap text-gold uppercase sm:px-4">{s.label}</span>
                    </th>
                  </tr>
                  {s.rows.map((r) => (
                    <tr key={r.id}>
                      <th scope="row" className={`${firstCol} z-10 border-b border-line bg-ink p-3 text-left align-top text-xs font-normal text-cream/80 sm:p-4 sm:text-sm`}>
                        {r.label}
                      </th>
                      {r.cells.map((c, i) => (
                        <td key={cols[i].g.id} className="border-b border-l border-line p-3 align-top sm:p-4">
                          <CellView cell={c} yes={t("yes")} no={t("no")} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          {shown.length === 0 && <p className="mt-6 text-center text-mist">{t("noDifferences")}</p>}
        </section>
      )}
    </div>
  );
}

/** Small 2WD / 4WD switch in a grade's column header. */
function DriveSwitch({ label, drives, value, onChange }: { label: string; drives: DriveType[]; value: DriveType; onChange: (d: DriveType) => void }) {
  return (
    <span role="group" aria-label={label} className="mt-2 flex w-fit rounded-full border border-line bg-panel p-0.5 text-xs font-normal">
      {drives.map((d) => {
        const on = d === value;
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(d)}
            className={`rounded-full px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-gold-light ${on ? "bg-gold text-ink" : "text-cream/75 hover:text-cream"}`}
          >
            {DRIVE_LABEL[d]}
          </button>
        );
      })}
    </span>
  );
}

function CellView({ cell, yes, no }: { cell: CompareCell; yes: string; no: string }) {
  if (!cell) return <span className="text-mist">–</span>;
  if (cell.kind === "yes")
    return (
      <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-emerald-500/15 text-emerald-300">
        <Check width={16} height={16} />
        <span className="sr-only">{yes}</span>
      </span>
    );
  if (cell.kind === "no")
    return (
      <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-red-500/10 text-red-300/80">
        <Cross width={16} height={16} />
        <span className="sr-only">{no}</span>
      </span>
    );
  if (cell.parts?.length)
    return (
      <ul className="space-y-1.5">
        {cell.parts.map((p) => (
          <li key={p.label}>
            <span className="block text-xs text-mist">{p.label}</span>
            <span className="text-cream">{p.value}</span>
          </li>
        ))}
      </ul>
    );
  return <span className="text-cream">{cell.text}</span>;
}
