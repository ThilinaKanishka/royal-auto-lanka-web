"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteShippingRows, importShippingRows, saveShippingRow, type ShippingInput } from "@/app/admin/actions/tools";
import type { AdminShippingRow } from "@/lib/admin/tools";
import { parseDate, splitRows } from "@/lib/admin/parse";
import { SHIPPING_STATUSES, type ShippingStatus } from "@/lib/tools";
import type { Localized } from "@/lib/i18n-content";
import LangTabs, { type LangCode } from "../LangTabs";
import { EmptyState, FilterChips, Notice } from "../ui";
import { IconEdit, IconPlus, IconTrash, IconUpload } from "../icons";

const PORTS = ["Nagoya", "Yokohama", "Kobe", "Osaka", "Kawasaki", "Tokyo", "Chiba", "Hakata", "Moji", "Toyohashi", "Kisarazu"];
const STATUS_STYLE: Record<ShippingStatus, string> = {
  scheduled: "bg-sky-500/15 text-sky-200",
  departed: "bg-gold/20 text-gold-light",
  arrived: "bg-emerald-500/15 text-emerald-200",
  delayed: "bg-red-500/15 text-red-200",
};
const label = (s: string) => s[0].toUpperCase() + s.slice(1);

type Draft = { vessel_name: string; departure_port: string; departure_date: string; eta_colombo: string; status: ShippingStatus; notes: Localized };
const blank = (): Draft => ({ vessel_name: "", departure_port: "", departure_date: "", eta_colombo: "", status: "scheduled", notes: { en: "", si: "", ta: "" } });

export default function ShippingAdmin({ rows, updatedAt }: { rows: AdminShippingRow[]; updatedAt: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [filter, setFilter] = useState<"upcoming" | "past" | "all">("upcoming");
  const [showPaste, setShowPaste] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const today = new Date().toISOString().slice(0, 10);
  const isPast = (r: AdminShippingRow) => r.status === "arrived" || (r.eta_colombo ?? r.departure_date) < today;
  const shown = rows.filter((r) => filter === "all" || (filter === "past" ? isPast(r) : !isPast(r))).sort((a, b) => (filter === "past" ? b.departure_date.localeCompare(a.departure_date) : a.departure_date.localeCompare(b.departure_date)));

  function run(fn: () => Promise<{ ok?: boolean; message?: string }>, done?: () => void, okText?: string) {
    setMsg(null);
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        done?.();
        setMsg({ ok: true, text: res.message ?? okText ?? "Saved. The website is updated." });
        router.refresh();
      } else setMsg({ ok: false, text: res.message ?? "Could not save" });
    });
  }

  const toInput = (d: Draft): ShippingInput => ({ ...d, eta_colombo: d.eta_colombo || null });

  return (
    <div>
      <p className="mb-4 text-sm text-mist">
        Last updated on the website: <span className="text-cream">{updatedAt ? new Date(updatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo" }) : "never"}</span> (changes automatically when you save).
      </p>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}

      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => setEditing("new")} className="btn btn-gold min-h-11 px-5">
          <IconPlus /> <span className="btn-label">Add vessel</span>
        </button>
        <button type="button" onClick={() => setShowPaste((s) => !s)} className="btn btn-ghost min-h-11 px-5">
          <IconUpload /> <span className="btn-label">Paste from spreadsheet</span>
        </button>
      </div>

      {showPaste && <BulkPaste pending={pending} onImport={(list) => run(() => importShippingRows(list), () => setShowPaste(false))} />}

      {editing === "new" && (
        <RowForm initial={blank()} pending={pending} onCancel={() => setEditing(null)} onSave={(d) => run(() => saveShippingRow(null, toInput(d)), () => setEditing(null))} />
      )}

      <FilterChips
        value={filter}
        onChange={(f) => {
          setFilter(f);
          setSelected([]);
        }}
        options={[
          { key: "upcoming", label: "Upcoming & at sea", count: rows.filter((r) => !isPast(r)).length },
          { key: "past", label: "Arrived / past", count: rows.filter(isPast).length },
          { key: "all", label: "All", count: rows.length },
        ]}
      />

      {selected.length > 0 && (
        <div className="mb-3 flex items-center gap-3 rounded-xl border border-red-400/30 bg-red-500/5 px-4 py-2 text-sm">
          {selected.length} selected
          <button
            type="button"
            disabled={pending}
            onClick={() => confirm(`Delete ${selected.length} vessel(s)?`) && run(() => deleteShippingRows(selected), () => setSelected([]), "Deleted.")}
            className="ml-auto rounded-full bg-red-500/20 px-3 py-1 text-red-100"
          >
            Delete selected
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <EmptyState>No vessels here.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {shown.map((r) =>
            editing === r.id ? (
              <li key={r.id}>
                <RowForm
                  initial={{ ...r, eta_colombo: r.eta_colombo ?? "", notes: { en: r.notes.en, si: r.notes.si ?? "", ta: r.notes.ta ?? "" } }}
                  pending={pending}
                  onCancel={() => setEditing(null)}
                  onSave={(d) => run(() => saveShippingRow(r.id, toInput(d)), () => setEditing(null))}
                />
              </li>
            ) : (
              <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel p-3">
                <input
                  type="checkbox"
                  aria-label={`Select ${r.vessel_name}`}
                  checked={selected.includes(r.id)}
                  onChange={(e) => setSelected((s) => (e.target.checked ? [...s, r.id] : s.filter((x) => x !== r.id)))}
                  className="h-4 w-4 accent-[#b59a6e]"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{r.vessel_name}</p>
                  <p className="text-xs text-mist">
                    {r.departure_port} · departs {r.departure_date} · Colombo {r.eta_colombo ?? "TBC"}
                  </p>
                </div>
                <select
                  aria-label="Status"
                  value={r.status}
                  disabled={pending}
                  onChange={(e) =>
                    run(() =>
                      saveShippingRow(r.id, {
                        vessel_name: r.vessel_name,
                        departure_port: r.departure_port,
                        departure_date: r.departure_date,
                        eta_colombo: r.eta_colombo,
                        status: e.target.value as ShippingStatus,
                        notes: { en: r.notes.en, si: r.notes.si ?? "", ta: r.notes.ta ?? "" },
                      }),
                    )
                  }
                  className={`rounded-full border-0 px-3 py-1.5 text-xs ${STATUS_STYLE[r.status]}`}
                >
                  {SHIPPING_STATUSES.map((s) => (
                    <option key={s} value={s} className="bg-panel text-cream">{label(s)}</option>
                  ))}
                </select>
                <button type="button" aria-label="Edit" onClick={() => setEditing(r.id)} className="grid h-9 w-9 place-items-center rounded-full text-cream/70 hover:bg-cream/10">
                  <IconEdit width={17} height={17} />
                </button>
                <button
                  type="button"
                  aria-label="Delete"
                  disabled={pending}
                  onClick={() => confirm(`Delete ${r.vessel_name}?`) && run(() => deleteShippingRows([r.id]), undefined, "Deleted.")}
                  className="grid h-9 w-9 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10"
                >
                  <IconTrash width={16} height={16} />
                </button>
              </li>
            ),
          )}
        </ul>
      )}
      <datalist id="ports">
        {PORTS.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
    </div>
  );
}

function RowForm({ initial, pending, onSave, onCancel }: { initial: Draft; pending: boolean; onSave: (d: Draft) => void; onCancel: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [lang, setLang] = useState<LangCode>("en");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
      className="mb-4 rounded-2xl border border-gold/40 bg-panel/70 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block lg:col-span-2">
          <span className="mb-1 block text-xs text-mist">Vessel name *</span>
          <input value={d.vessel_name} onChange={(e) => set("vessel_name", e.target.value)} className="field" autoFocus />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Departure port *</span>
          <input value={d.departure_port} onChange={(e) => set("departure_port", e.target.value)} list="ports" className="field" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Departure date *</span>
          <input type="date" value={d.departure_date} onChange={(e) => set("departure_date", e.target.value)} className="field" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Arrival in Colombo</span>
          <input type="date" value={d.eta_colombo} onChange={(e) => set("eta_colombo", e.target.value)} className="field" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Status</span>
          <select value={d.status} onChange={(e) => set("status", e.target.value as ShippingStatus)} className="field">
            {SHIPPING_STATUSES.map((s) => (
              <option key={s} value={s}>{label(s)}</option>
            ))}
          </select>
        </label>
        <div className="sm:col-span-2 lg:col-span-4">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-xs text-mist">Note (optional, e.g. “Delayed by weather”)</span>
            <LangTabs label="Note" value={lang} onChange={setLang} filled={{ en: !!d.notes.en, si: !!d.notes.si, ta: !!d.notes.ta }} />
          </div>
          <input lang={lang} value={d.notes[lang] ?? ""} onChange={(e) => set("notes", { ...d.notes, [lang]: e.target.value })} placeholder={lang !== "en" && d.notes.en ? `= ${d.notes.en}` : ""} className="field" />
        </div>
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

function parseStatus(s: string | undefined): ShippingStatus {
  const v = (s ?? "").toLowerCase();
  if (/arriv/.test(v)) return "arrived";
  if (/delay|late/.test(v)) return "delayed";
  if (/depart|sail|at sea|left/.test(v)) return "departed";
  return "scheduled";
}

/** Paste rows copied from Excel / Google Sheets: Vessel | Port | Departure | Arrival | Status */
function BulkPaste({ pending, onImport }: { pending: boolean; onImport: (rows: ShippingInput[]) => void }) {
  const [text, setText] = useState("");
  const parsed = useMemo(() => {
    const rows = splitRows(text).filter((cells) => !/^vessel/i.test(cells[0] ?? ""));
    return rows.map((c, i) => {
      const departure = parseDate(c[2] ?? "");
      const eta = c[3] ? parseDate(c[3]) : null;
      const error = !c[0] ? "missing vessel" : !c[1] ? "missing port" : !departure ? `can’t read departure “${c[2] ?? ""}”` : c[3] && !eta ? `can’t read arrival “${c[3]}”` : "";
      return { line: i + 1, error, row: { vessel_name: c[0] ?? "", departure_port: c[1] ?? "", departure_date: departure ?? "", eta_colombo: eta, status: parseStatus(c[4]) } as ShippingInput };
    });
  }, [text]);
  const bad = parsed.filter((p) => p.error);

  return (
    <div className="mb-5 rounded-2xl border border-line bg-panel/60 p-4">
      <p className="mb-2 text-sm">
        Copy rows from Excel or Google Sheets and paste them here. Columns in this order: <strong>Vessel · Port · Departure date · Arrival in Colombo · Status</strong>. A header row is skipped. Dates like 05/12/2026 (day first), 2026-12-05 or 5 Dec 2026 are fine.
      </p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder={"Morning Lucy\tNagoya\t05/12/2026\t20/12/2026\tScheduled"} className="field font-mono text-xs" />
      {parsed.length > 0 && (
        <div className="mt-3 max-h-64 overflow-auto rounded-xl border border-line text-xs">
          <table className="w-full">
            <thead className="bg-panel text-left text-mist">
              <tr><th className="p-2">#</th><th className="p-2">Vessel</th><th className="p-2">Port</th><th className="p-2">Departs</th><th className="p-2">Arrives</th><th className="p-2">Status</th></tr>
            </thead>
            <tbody>
              {parsed.map((p) => (
                <tr key={p.line} className={`border-t border-line ${p.error ? "bg-red-500/10 text-red-200" : ""}`}>
                  <td className="p-2">{p.line}</td>
                  {p.error ? (
                    <td className="p-2" colSpan={5}>{p.error}</td>
                  ) : (
                    <>
                      <td className="p-2">{p.row.vessel_name}</td>
                      <td className="p-2">{p.row.departure_port}</td>
                      <td className="p-2">{p.row.departure_date}</td>
                      <td className="p-2">{p.row.eta_colombo ?? "TBC"}</td>
                      <td className="p-2">{label(p.row.status)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <button
        type="button"
        disabled={pending || parsed.length === 0 || bad.length > 0}
        onClick={() => onImport(parsed.map((p) => p.row))}
        className="btn btn-gold mt-3 min-h-10 px-6 disabled:opacity-50"
      >
        <span className="btn-label">{bad.length ? `Fix ${bad.length} row(s) first` : `Add ${parsed.length} vessel(s)`}</span>
      </button>
    </div>
  );
}
