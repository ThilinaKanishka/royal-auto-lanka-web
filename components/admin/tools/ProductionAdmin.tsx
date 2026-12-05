"use client";

import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { deleteRanges, importRanges, saveRange, type RangeInput } from "@/app/admin/actions/tools";
import type { AdminRange } from "@/lib/admin/tools";
import { parseInteger, splitRows } from "@/lib/admin/parse";
import { EmptyState, Notice } from "../ui";
import { IconEdit, IconPlus, IconSearch, IconTrash, IconUpload } from "../icons";

type Draft = { chassis_code: string; serial_from: string; serial_to: string; year: string; month: string; model_name: string; grade: string };
const blank: Draft = { chassis_code: "", serial_from: "", serial_to: "", year: "", month: "", model_name: "", grade: "" };

function toInput(d: Draft): RangeInput {
  const n = (s: string) => parseInteger(s) ?? Number.NaN;
  return {
    chassis_code: d.chassis_code,
    serial_from: n(d.serial_from),
    serial_to: n(d.serial_to),
    year: n(d.year),
    month: d.month.trim() ? n(d.month) : null,
    model_name: d.model_name,
    grade: d.grade.trim() || null,
  };
}

export default function ProductionAdmin({ rows, total, q }: { rows: AdminRange[]; total: number; q: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [search, setSearch] = useState(q);

  function run(fn: () => Promise<{ ok?: boolean; message?: string }>, done?: () => void, okText = "Saved.") {
    setMsg(null);
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        done?.();
        setMsg({ ok: true, text: res.message ?? okText });
        router.refresh();
      } else setMsg({ ok: false, text: res.message ?? "Could not save" });
    });
  }

  return (
    <div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => setEditing("new")} className="btn btn-gold min-h-11 px-5">
          <IconPlus /> <span className="btn-label">Add range</span>
        </button>
        <button type="button" onClick={() => setShowImport((s) => !s)} className="btn btn-ghost min-h-11 px-5">
          <IconUpload /> <span className="btn-label">Import CSV</span>
        </button>
      </div>

      {showImport && <CsvImport pending={pending} onImport={(list, replace) => run(() => importRanges(list, replace), () => setShowImport(false))} />}
      {editing === "new" && <RangeForm initial={blank} pending={pending} onCancel={() => setEditing(null)} onSave={(d) => run(() => saveRange(null, toInput(d)), () => setEditing(null))} />}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          router.push(search.trim() ? `${pathname}?q=${encodeURIComponent(search.trim())}` : pathname);
        }}
        className="relative mb-3"
      >
        <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mist" />
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search chassis code or model, then press Enter" aria-label="Search ranges" className="field pl-11" />
      </form>
      <p className="mb-3 text-xs text-mist">
        {total} range{total === 1 ? "" : "s"}{q ? ` matching “${q}”` : " in total"}
        {total > rows.length ? ` · showing the first ${rows.length}` : ""}
      </p>

      {rows.length === 0 ? (
        <EmptyState>{q ? "No ranges match." : "No production ranges yet. Add one or import a CSV file."}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-panel text-left text-xs text-mist">
              <tr>
                <th className="p-2.5">Chassis code</th>
                <th className="p-2.5">Serial from – to</th>
                <th className="p-2.5">Year / month</th>
                <th className="p-2.5">Model</th>
                <th className="p-2.5">Grade</th>
                <th className="p-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) =>
                editing === r.id ? (
                  <tr key={r.id}>
                    <td colSpan={6} className="p-2">
                      <RangeForm
                        initial={{ chassis_code: r.chassis_code, serial_from: String(r.serial_from), serial_to: String(r.serial_to), year: String(r.year), month: r.month ? String(r.month) : "", model_name: r.model_name, grade: r.grade ?? "" }}
                        pending={pending}
                        onCancel={() => setEditing(null)}
                        onSave={(d) => run(() => saveRange(r.id, toInput(d)), () => setEditing(null))}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr key={r.id} className="border-t border-line">
                    <td className="p-2.5 font-mono">{r.chassis_code}</td>
                    <td className="p-2.5 font-mono text-xs whitespace-nowrap">{r.serial_from.toLocaleString("en-US")} – {r.serial_to.toLocaleString("en-US")}</td>
                    <td className="p-2.5 whitespace-nowrap">{r.year}{r.month ? ` / ${String(r.month).padStart(2, "0")}` : ""}</td>
                    <td className="p-2.5">{r.model_name}</td>
                    <td className="p-2.5 text-mist">{r.grade ?? "–"}</td>
                    <td className="p-1.5 whitespace-nowrap">
                      <button type="button" aria-label="Edit" onClick={() => setEditing(r.id)} className="inline-grid h-8 w-8 place-items-center rounded-full text-cream/70 hover:bg-cream/10">
                        <IconEdit width={16} height={16} />
                      </button>
                      <button type="button" aria-label="Delete" disabled={pending} onClick={() => confirm("Delete this range?") && run(() => deleteRanges([r.id]), undefined, "Deleted.")} className="inline-grid h-8 w-8 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10">
                        <IconTrash width={15} height={15} />
                      </button>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function RangeForm({ initial, pending, onSave, onCancel }: { initial: Draft; pending: boolean; onSave: (d: Draft) => void; onCancel: () => void }) {
  const [d, setD] = useState(initial);
  const f = (k: keyof Draft, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="mb-1 block text-xs text-mist">{label}</span>
      <input value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} className="field" {...props} />
    </label>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
      className="mb-4 rounded-2xl border border-gold/40 bg-panel/70 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {f("chassis_code", "Chassis code *", { placeholder: "KSP210", autoCapitalize: "characters", autoFocus: true })}
        {f("serial_from", "Serial from *", { inputMode: "numeric", placeholder: "0000001" })}
        {f("serial_to", "Serial to *", { inputMode: "numeric", placeholder: "0099999" })}
        {f("year", "Year *", { inputMode: "numeric", placeholder: "2019" })}
        {f("month", "Month (1–12)", { inputMode: "numeric" })}
        {f("model_name", "Model *", { placeholder: "Toyota Yaris" })}
        {f("grade", "Grade")}
      </div>
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={pending} className="btn btn-gold min-h-10 px-6 disabled:opacity-60">
          <span className="btn-label">{pending ? "Saving…" : "Save"}</span>
        </button>
        <button type="button" onClick={onCancel} className="btn btn-ghost min-h-10 px-5">
          <span className="btn-label">Cancel</span>
        </button>
      </div>
    </form>
  );
}

/** CSV: chassis_code, serial_from, serial_to, year, month, model, grade */
function CsvImport({ pending, onImport }: { pending: boolean; onImport: (rows: RangeInput[], replace: boolean) => void }) {
  const [text, setText] = useState("");
  const [replace, setReplace] = useState(false);

  const parsed = useMemo(() => {
    const rows = splitRows(text).filter((c) => !/chassis/i.test(c[0] ?? ""));
    return rows.map((c, i) => {
      const input: RangeInput = {
        chassis_code: (c[0] ?? "").toUpperCase().replace(/[^A-Z0-9]/g, ""),
        serial_from: parseInteger(c[1]) ?? Number.NaN,
        serial_to: parseInteger(c[2]) ?? Number.NaN,
        year: parseInteger(c[3]) ?? Number.NaN,
        month: c[4] ? (parseInteger(c[4]) ?? Number.NaN) : null,
        model_name: c[5] ?? "",
        grade: c[6] || null,
      };
      const error = !input.chassis_code
        ? "missing chassis code"
        : Number.isNaN(input.serial_from) || Number.isNaN(input.serial_to)
          ? "serials must be numbers"
          : input.serial_to < input.serial_from
            ? "serial to < serial from"
            : Number.isNaN(input.year)
              ? "year must be a number"
              : input.month !== null && (Number.isNaN(input.month) || input.month < 1 || input.month > 12)
                ? "month must be 1–12"
                : !input.model_name
                  ? "missing model"
                  : "";
      return { line: i + 1, input, error };
    });
  }, [text]);
  const bad = parsed.filter((p) => p.error);

  return (
    <div className="mb-5 rounded-2xl border border-line bg-panel/60 p-4">
      <p className="mb-2 text-sm">
        Columns: <strong>chassis_code, serial_from, serial_to, year, month, model, grade</strong> (month and grade can be empty). A header row is skipped. Choose a .csv file or paste the rows.
      </p>
      <input
        type="file"
        accept=".csv,text/csv,text/plain"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file) setText(await file.text());
        }}
        className="mb-2 block text-sm text-mist file:mr-3 file:rounded-full file:border file:border-line file:bg-panel file:px-4 file:py-2 file:text-cream"
      />
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={"KSP210,0000001,0099999,2020,3,Toyota Yaris,X"} className="field font-mono text-xs" />
      {parsed.length > 0 && (
        <p className="mt-2 text-sm">
          {parsed.length} row(s) read{bad.length ? <span className="text-red-300"> · {bad.length} with problems:</span> : " · all OK"}
        </p>
      )}
      {bad.length > 0 && (
        <ul className="mt-1 max-h-32 overflow-auto text-xs text-red-200">
          {bad.slice(0, 50).map((b) => (
            <li key={b.line}>Row {b.line}: {b.error}</li>
          ))}
        </ul>
      )}
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} className="h-4 w-4 accent-[#b59a6e]" />
        Replace the existing ranges for these chassis codes (instead of adding to them)
      </label>
      <button
        type="button"
        disabled={pending || parsed.length === 0 || bad.length > 0}
        onClick={() => onImport(parsed.map((p) => p.input), replace)}
        className="btn btn-gold mt-3 min-h-10 px-6 disabled:opacity-50"
      >
        <span className="btn-label">{pending ? "Importing…" : bad.length ? "Fix the problems first" : `Import ${parsed.length} row(s)`}</span>
      </button>
    </div>
  );
}
