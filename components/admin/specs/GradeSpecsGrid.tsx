"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteGrade, duplicateGrade, saveGradeGrid } from "@/app/admin/actions/specs";
import { DATA_STATUSES, GRADE_FIELDS, STATUS_LABEL, type DataStatus } from "@/lib/specs";
import { Notice } from "../ui";
import { IconArrowDown, IconArrowUp, IconEdit, IconPlus, IconTrash } from "../icons";

export type GridGrade = { id: string; name: string; data_status: DataStatus; fields: Record<string, string>; images: number; saved: boolean };

const blank = (): GridGrade => ({ id: crypto.randomUUID(), name: "", data_status: "needs_review", fields: {}, images: 0, saved: false });

/**
 * Spreadsheet-like editor: one row per grade, one column per spec. Edit
 * everything, then "Save all". Duplicate / delete act straight away.
 */
export default function GradeSpecsGrid({ generationId, initial }: { generationId: string; initial: GridGrade[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<GridGrade[]>(initial);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const edit = (id: string, patch: Partial<GridGrade> | ((g: GridGrade) => Partial<GridGrade>)) => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...(typeof patch === "function" ? patch(r) : patch) } : r)));
    setDirty(true);
    setMsg(null);
  };
  const setField = (id: string, key: string, value: string) => {
    edit(id, (r) => ({ fields: { ...r.fields, [key]: value } }));
    setErrors((e) => (e[id]?.[key] ? { ...e, [id]: { ...e[id], [key]: "" } } : e));
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    setRows((rs) => {
      const next = [...rs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setDirty(true);
  };

  function save() {
    setMsg(null);
    start(async () => {
      const res = await saveGradeGrid(
        generationId,
        rows.map((r) => ({ id: r.id, name: r.name, data_status: r.data_status, fields: r.fields })),
      );
      setErrors(res.rowErrors ?? {});
      setMsg({ ok: !!res.ok, text: res.message ?? (res.ok ? "Saved." : "Could not save") });
      if (res.ok) {
        setDirty(false);
        setRows((rs) => rs.map((r) => ({ ...r, saved: true })));
        router.refresh();
      }
    });
  }

  const needSave = () => {
    if (!dirty) return false;
    alert("Save your changes first.");
    return true;
  };

  function duplicate(r: GridGrade) {
    if (needSave()) return;
    start(async () => {
      const res = await duplicateGrade(r.id);
      setMsg({ ok: !!res.ok, text: res.message ?? "" });
      if (res.ok) router.refresh();
    });
  }

  function remove(r: GridGrade) {
    if (!r.saved) {
      setRows((rs) => rs.filter((x) => x.id !== r.id));
      return;
    }
    if (needSave()) return;
    if (!confirm(`Delete the grade “${r.name}” with its feature values and photos? This cannot be undone.`)) return;
    start(async () => {
      const res = await deleteGrade(r.id);
      setMsg({ ok: !!res.ok, text: res.ok ? `Deleted “${r.name}”.` : (res.message ?? "Could not delete") });
      if (res.ok) {
        setRows((rs) => rs.filter((x) => x.id !== r.id));
        router.refresh();
      }
    });
  }

  const cell = "border-l border-line p-1";
  const input = (bad?: string) => `field min-h-9 w-full px-2 py-1.5 text-sm ${bad ? "border-red-400/70" : ""}`;

  return (
    <div>
      <div className="sticky top-[3.4rem] z-20 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-ink/95 px-4 py-2.5 backdrop-blur sm:mx-0 sm:rounded-xl sm:border lg:top-0">
        <button
          type="button"
          onClick={() => {
            setRows((rs) => [...rs, blank()]);
            setDirty(true);
          }}
          className="btn btn-ghost min-h-10 px-4"
        >
          <IconPlus width={16} height={16} /> <span className="btn-label">Add grade</span>
        </button>
        <button type="button" onClick={save} disabled={pending || !dirty} className="btn btn-gold min-h-10 px-6 disabled:opacity-50">
          <span className="btn-label">{pending ? "Saving…" : dirty ? "Save all grades" : "Saved"}</span>
        </button>
      </div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-mist">No grades yet. Use “Add grade”.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line" data-lenis-prevent>
          <table className="border-collapse text-sm">
            <thead>
              <tr className="bg-panel text-left text-xs text-mist">
                <th className="sticky left-0 z-10 min-w-52 bg-panel p-2 font-medium">Grade name</th>
                <th className="min-w-32 border-l border-line p-2 font-medium">Status</th>
                {GRADE_FIELDS.map((f) => (
                  <th key={f.key} className="border-l border-line p-2 font-medium whitespace-nowrap" style={{ minWidth: f.width }} title={f.label}>
                    {f.short}
                  </th>
                ))}
                <th className="border-l border-line p-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const e = errors[r.id] ?? {};
                return (
                  <tr key={r.id} className="border-t border-line align-top">
                    <td className="sticky left-0 z-10 bg-ink p-1">
                      <input value={r.name} onChange={(ev) => edit(r.id, { name: ev.target.value })} placeholder="e.g. 1.5 EX Saloon" aria-label="Grade name" className={input(e.name || (!r.name.trim() ? "empty" : ""))} />
                      {e.name && <p className="px-1 pt-0.5 text-[0.7rem] text-red-300">{e.name}</p>}
                    </td>
                    <td className={cell}>
                      <select value={r.data_status} onChange={(ev) => edit(r.id, { data_status: ev.target.value as DataStatus })} aria-label="Status" className={`${input()} ${r.data_status === "published" ? "text-emerald-200" : "text-amber-200"}`}>
                        {DATA_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                    {GRADE_FIELDS.map((f) => (
                      <td key={f.key} className={cell}>
                        {f.type === "select" ? (
                          <select value={r.fields[f.key] ?? ""} onChange={(ev) => setField(r.id, f.key, ev.target.value)} aria-label={f.label} className={input(e[f.key])}>
                            <option value="">–</option>
                            {f.options!.map((o) => (
                              <option key={o} value={o}>
                                {f.optionLabels?.[o] ?? o}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            value={r.fields[f.key] ?? ""}
                            onChange={(ev) => setField(r.id, f.key, ev.target.value)}
                            inputMode={f.type === "text" ? undefined : "decimal"}
                            aria-label={f.label}
                            title={e[f.key] || f.label}
                            className={input(e[f.key])}
                          />
                        )}
                        {e[f.key] && <p className="px-1 pt-0.5 text-[0.7rem] leading-tight text-red-300">{e[f.key]}</p>}
                      </td>
                    ))}
                    <td className={`${cell} whitespace-nowrap`}>
                      <div className="flex items-center gap-0.5">
                        <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="grid h-8 w-8 place-items-center rounded-full disabled:opacity-30">
                          <IconArrowUp width={15} height={15} className="rotate-90" />
                        </button>
                        <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === rows.length - 1} className="grid h-8 w-8 place-items-center rounded-full disabled:opacity-30">
                          <IconArrowDown width={15} height={15} className="rotate-90" />
                        </button>
                        {r.saved ? (
                          <Link href={`/admin/tools/grades/${r.id}`} className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-xs text-cream/80 hover:bg-cream/10" title="Photos and full form">
                            <IconEdit width={14} height={14} /> Open{r.images ? ` · ${r.images} photos` : ""}
                          </Link>
                        ) : (
                          <span className="px-2 text-xs text-mist">new</span>
                        )}
                        {r.saved && (
                          <button type="button" onClick={() => duplicate(r)} disabled={pending} className="h-8 rounded-full px-2 text-xs text-cream/80 hover:bg-cream/10">
                            Duplicate
                          </button>
                        )}
                        <button type="button" aria-label={`Delete ${r.name || "grade"}`} onClick={() => remove(r)} disabled={pending} className="grid h-8 w-8 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10">
                          <IconTrash width={14} height={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-mist">
        Empty cells show “–” on the website. Fuel economy needs its test (10-15, JC08 or WLTC). Power is in kW (PS is worked out). New and duplicated grades start as “Needs review”.
      </p>
    </div>
  );
}
