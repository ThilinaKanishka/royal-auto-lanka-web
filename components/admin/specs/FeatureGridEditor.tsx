"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveFeatureGrid } from "@/app/admin/actions/specs";
import type { AdminCell, AdminFeature } from "@/lib/admin/specs";
import type { Localized } from "@/lib/i18n-content";
import { SECTION_LABEL as SECTION_LABELS, SPEC_FEATURE_SECTIONS as FEATURE_SECTIONS, type SpecFeatureSection as FeatureSection } from "@/lib/specs";
import LangTabs, { type LangCode } from "../LangTabs";
import { Notice } from "../ui";
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from "../icons";

type Feature = { id: string; key: string; section: FeatureSection; label: Localized };
type Cell = { kind: "" | "yes" | "no" | "text"; text: Localized };
const EMPTY: Cell = { kind: "", text: { en: "", si: "", ta: "" } };

/**
 * Spreadsheet-like editor: one row per feature, one column per grade. Each
 * cell is a tick, a cross, a short text, or empty. The language switch changes
 * which language you are typing feature names and texts in.
 */
export default function FeatureGridEditor({
  generationId,
  data,
}: {
  generationId: string;
  data: { grades: { id: string; name: string }[]; features: AdminFeature[]; values: AdminCell[] };
}) {
  const router = useRouter();
  const [lang, setLang] = useState<LangCode>("en");
  const [features, setFeatures] = useState<Feature[]>(data.features);
  const [cells, setCells] = useState<Record<string, Cell>>(() => {
    const map: Record<string, Cell> = {};
    for (const v of data.values) map[`${v.featureId}:${v.gradeId}`] = { kind: v.kind, text: { en: v.text.en, si: v.text.si ?? "", ta: v.text.ta ?? "" } };
    return map;
  });
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const grades = data.grades;

  const change = () => {
    setDirty(true);
    setMsg(null);
  };
  const setCell = (key: string, patch: Partial<Cell>) => {
    setCells((c) => ({ ...c, [key]: { ...(c[key] ?? EMPTY), ...patch } }));
    change();
  };
  const setLabel = (id: string, value: string) => {
    setFeatures((fs) => fs.map((f) => (f.id === id ? { ...f, label: { ...f.label, [lang]: value } } : f)));
    change();
  };
  const addFeature = (section: FeatureSection) => {
    setFeatures((fs) => [...fs, { id: crypto.randomUUID(), key: "", section, label: { en: "", si: "", ta: "" } }]);
    change();
  };
  const removeFeature = (id: string) => {
    setFeatures((fs) => fs.filter((f) => f.id !== id));
    change();
  };
  const moveFeature = (id: string, d: -1 | 1) => {
    setFeatures((fs) => {
      const f = fs.find((x) => x.id === id)!;
      const same = fs.filter((x) => x.section === f.section);
      const i = same.indexOf(f);
      const j = i + d;
      if (j < 0 || j >= same.length) return fs;
      const a = fs.indexOf(same[i]);
      const b = fs.indexOf(same[j]);
      const next = [...fs];
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    });
    change();
  };
  /** Tick or cross a whole row at once */
  const fillRow = (featureId: string, kind: "yes" | "no") => {
    setCells((c) => {
      const next = { ...c };
      for (const g of grades) next[`${featureId}:${g.id}`] = { kind, text: { en: "", si: "", ta: "" } };
      return next;
    });
    change();
  };

  function save() {
    setMsg(null);
    const values = Object.entries(cells)
      .filter(([, c]) => c.kind)
      .map(([key, c]) => {
        const [featureId, gradeId] = key.split(":");
        return { featureId, gradeId, kind: c.kind as "yes" | "no" | "text", text: c.text };
      });
    startTransition(async () => {
      const res = await saveFeatureGrid(generationId, { features, values });
      setMsg({ ok: !!res.ok, text: res.message ?? (res.ok ? "Saved." : "Could not save") });
      if (res.ok) {
        setDirty(false);
        router.refresh();
      }
    });
  }

  const missing = useMemo(() => features.filter((f) => !f.label.en.trim()).length, [features]);

  if (grades.length === 0) return <p className="text-sm text-mist">Add and save at least one grade first.</p>;

  return (
    <div>
      <div className="sticky top-[3.4rem] z-20 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-ink/95 px-4 py-2.5 backdrop-blur sm:mx-0 sm:rounded-xl sm:border lg:top-0">
        <div className="flex items-center gap-3">
          <LangTabs label="Grid" value={lang} onChange={setLang} />
          <span className="hidden text-xs text-mist sm:inline">Language of feature names and texts</span>
        </div>
        <button type="button" onClick={save} disabled={pending || !dirty} className="btn btn-gold min-h-10 px-6 disabled:opacity-50">
          <span className="btn-label">{pending ? "Saving…" : dirty ? "Save grid" : "Saved"}</span>
        </button>
      </div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      {missing > 0 && lang !== "en" && <Notice tone="info">{missing} feature(s) have no English name yet. Switch to EN to fill them in.</Notice>}

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-panel">
              <th className="sticky left-0 z-10 min-w-56 bg-panel p-2.5 text-left text-xs font-medium text-mist">Feature</th>
              {grades.map((g) => (
                <th key={g.id} className="min-w-40 border-l border-line p-2.5 text-left font-medium">{g.name}</th>
              ))}
            </tr>
          </thead>
          {FEATURE_SECTIONS.map((section) => {
            const rows = features.filter((f) => f.section === section);
            return (
              <tbody key={section}>
                <tr className="border-t border-line bg-panel/60">
                  <th colSpan={grades.length + 1} className="p-0 text-left">
                    <span className="sticky left-0 inline-block px-2.5 py-2 text-xs font-semibold tracking-[0.18em] text-gold uppercase">{SECTION_LABELS[section]}</span>
                  </th>
                </tr>
                {rows.map((f, i) => (
                  <tr key={f.id} className="border-t border-line align-top">
                    <td className="sticky left-0 z-10 bg-ink p-2">
                      <input
                        lang={lang}
                        value={f.label[lang] ?? ""}
                        onChange={(e) => setLabel(f.id, e.target.value)}
                        placeholder={lang === "en" ? "Feature name" : f.label.en ? `= ${f.label.en}` : "Feature name"}
                        aria-label="Feature name"
                        className={`field min-h-9 py-1.5 text-sm ${lang === "en" && !f.label.en.trim() ? "border-red-400/60" : ""}`}
                      />
                      <div className="mt-1 flex items-center gap-0.5 text-[0.7rem] text-mist">
                        {f.key && <span className="mr-1 font-mono text-[0.65rem] text-mist/70" title="Key: lines this feature up with other vehicles in Vehicle Comparisons">{f.key}</span>}
                        <button type="button" onClick={() => fillRow(f.id, "yes")} className="rounded px-1.5 py-0.5 hover:bg-cream/10" title="Tick for every grade">all ✓</button>
                        <button type="button" onClick={() => fillRow(f.id, "no")} className="rounded px-1.5 py-0.5 hover:bg-cream/10" title="Cross for every grade">all ✗</button>
                        <span className="ml-auto" />
                        <button type="button" aria-label="Move up" onClick={() => moveFeature(f.id, -1)} disabled={i === 0} className="grid h-7 w-7 place-items-center rounded-full disabled:opacity-30">
                          <IconArrowUp width={15} height={15} className="rotate-90" />
                        </button>
                        <button type="button" aria-label="Move down" onClick={() => moveFeature(f.id, 1)} disabled={i === rows.length - 1} className="grid h-7 w-7 place-items-center rounded-full disabled:opacity-30">
                          <IconArrowDown width={15} height={15} className="rotate-90" />
                        </button>
                        <button type="button" aria-label="Delete feature" onClick={() => removeFeature(f.id)} className="grid h-7 w-7 place-items-center rounded-full text-red-300/80">
                          <IconTrash width={14} height={14} />
                        </button>
                      </div>
                    </td>
                    {grades.map((g) => {
                      const key = `${f.id}:${g.id}`;
                      const c = cells[key] ?? EMPTY;
                      return (
                        <td key={g.id} className="border-l border-line p-2">
                          <div className="flex gap-1" role="group" aria-label={`${f.label.en || "Feature"} – ${g.name}`}>
                            {(["yes", "no", "text"] as const).map((k) => (
                              <button
                                key={k}
                                type="button"
                                aria-pressed={c.kind === k}
                                onClick={() => setCell(key, { kind: c.kind === k ? "" : k })}
                                className={`h-9 min-w-9 rounded-lg border px-2 text-sm transition-colors ${
                                  c.kind === k
                                    ? k === "yes"
                                      ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                                      : k === "no"
                                        ? "border-red-400/60 bg-red-500/15 text-red-200"
                                        : "border-gold bg-gold/15 text-gold-light"
                                    : "border-line text-cream/50 hover:text-cream"
                                }`}
                              >
                                {k === "yes" ? "✓" : k === "no" ? "✗" : "Aa"}
                              </button>
                            ))}
                          </div>
                          {c.kind === "text" && (
                            <input
                              lang={lang}
                              value={c.text[lang] ?? ""}
                              onChange={(e) => setCell(key, { text: { ...c.text, [lang]: e.target.value } })}
                              placeholder={lang === "en" ? "e.g. 1.5L, LED, 18-inch" : c.text.en ? `= ${c.text.en}` : "Text"}
                              aria-label="Value"
                              className="field mt-1.5 min-h-9 py-1.5 text-sm"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="border-t border-line">
                  <td colSpan={grades.length + 1} className="p-2">
                    <button type="button" onClick={() => addFeature(section)} className="sticky left-2 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-cream/80 hover:border-gold hover:text-cream">
                      <IconPlus width={15} height={15} /> Add {SECTION_LABELS[section].toLowerCase()} feature
                    </button>
                  </td>
                </tr>
              </tbody>
            );
          })}
        </table>
      </div>
      <p className="mt-2 text-xs text-mist">✓ = included, ✗ = not included, Aa = a short value (e.g. “1.5L” or “17-inch alloy”). Empty cells show “–”. Empty Sinhala / Tamil texts use English.</p>
    </div>
  );
}
