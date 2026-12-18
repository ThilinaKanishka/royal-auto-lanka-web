"use client";

/* eslint-disable @next/next/no-img-element -- small admin thumbnails of uploaded photos */

import { useActionState, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { deleteInspection, saveInspection, type InspectionFormState } from "@/app/admin/actions/inspections";
import { uploadImageToMedia } from "@/lib/admin/upload";
import {
  INSPECTION_ITEMS,
  PAINT_PANELS,
  TYRE_POSITIONS,
  inspectionScore,
  isInspectionComplete,
  type Inspection,
  type InspectionItemKey,
  type InspectionStatus,
  type PaintPanel,
  type TyrePosition,
} from "@/lib/inspection";
import LocalizedField from "./LocalizedField";
import { IconTrash, IconUpload } from "./icons";

export const ITEM_LABELS: Record<InspectionItemKey, string> = {
  paint: "Exterior paint",
  body: "Body and rust",
  tyres: "Tyres",
  engine: "Engine",
  gearbox: "Gearbox",
  obd: "OBD scan result",
  suspension: "Suspension",
  brakes: "Brakes",
  ac: "Air conditioning",
  electrics: "Electrics",
  interior: "Interior",
  underbody: "Underbody",
  documents: "Documents",
};

const ITEM_HINTS: Partial<Record<InspectionItemKey, string>> = {
  obd: "e.g. “No fault codes” or the codes found",
  documents: "Registration, number of owners and original book below",
};

const PANEL_LABELS: Record<PaintPanel, string> = {
  bonnet: "Bonnet",
  roof: "Roof",
  boot: "Boot / tailgate",
  frontBumper: "Front bumper",
  rearBumper: "Rear bumper",
  frontLeftFender: "Front left fender",
  frontRightFender: "Front right fender",
  frontLeftDoor: "Front left door",
  frontRightDoor: "Front right door",
  rearLeftDoor: "Rear left door",
  rearRightDoor: "Rear right door",
  rearLeftQuarter: "Rear left quarter",
  rearRightQuarter: "Rear right quarter",
};

const TYRE_LABELS: Record<TyrePosition, string> = {
  frontLeft: "Front left",
  frontRight: "Front right",
  rearLeft: "Rear left",
  rearRight: "Rear right",
  spare: "Spare",
};

const STATUS_STYLES: Record<InspectionStatus, { label: string; on: string }> = {
  pass: { label: "Pass", on: "border-emerald-400 bg-emerald-500/20 text-emerald-200" },
  attention: { label: "Attention", on: "border-amber-400 bg-amber-500/20 text-amber-200" },
  fail: { label: "Fail", on: "border-red-400 bg-red-500/20 text-red-200" },
};

const toNum = (s: string) => {
  const n = Number(s.replace(",", ".").trim());
  return s.trim() === "" || !Number.isFinite(n) ? null : n;
};

export default function InspectionForm({ initial, folder }: { initial: Inspection; folder: string }) {
  const [state, formAction, saving] = useActionState<InspectionFormState, FormData>(saveInspection.bind(null, initial.vehicleId), {});
  const [, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();
  const [deleteMsg, setDeleteMsg] = useState<string | null>(null);

  const [inspectorName, setInspectorName] = useState(initial.inspectorName);
  const [inspectedOn, setInspectedOn] = useState(initial.inspectedOn ?? "");
  const [statuses, setStatuses] = useState(() => Object.fromEntries(INSPECTION_ITEMS.map((k) => [k, initial.items[k].status])) as Record<InspectionItemKey, InspectionStatus | null>);
  const [photos, setPhotos] = useState(() => Object.fromEntries(INSPECTION_ITEMS.map((k) => [k, initial.items[k].photos])) as Record<InspectionItemKey, string[]>);
  const [paint, setPaint] = useState(() => Object.fromEntries(PAINT_PANELS.map((p) => [p, initial.paint[p]?.toString() ?? ""])) as Record<PaintPanel, string>);
  const [tyres, setTyres] = useState(
    () => Object.fromEntries(TYRE_POSITIONS.map((p) => [p, { tread: initial.tyres[p]?.treadMm?.toString() ?? "", year: initial.tyres[p]?.year?.toString() ?? "" }])) as Record<TyrePosition, { tread: string; year: string }>,
  );
  const [docs, setDocs] = useState({
    registration: initial.documents.registration,
    owners: initial.documents.owners?.toString() ?? "",
    originalBook: initial.documents.originalBook,
  });
  const [uploads, setUploads] = useState(0);

  const items = Object.fromEntries(INSPECTION_ITEMS.map((k) => [k, { status: statuses[k], note: { en: "" }, photos: photos[k] }])) as Inspection["items"];
  const complete = isInspectionComplete({ items, inspectorName, inspectedOn: inspectedOn || null });
  const score = inspectionScore(items);
  const showMessage = state.savedAt || state.message;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (uploads > 0) return;
    const fd = new FormData(e.currentTarget);
    const s = (k: string) => String(fd.get(k) ?? "");
    const inspection = {
      inspectorName,
      inspectedOn: inspectedOn || null,
      items: Object.fromEntries(
        INSPECTION_ITEMS.map((k) => [k, { status: statuses[k], photos: photos[k], note: { en: s(`note-${k}.en`), si: s(`note-${k}.si`), ta: s(`note-${k}.ta`) } }]),
      ),
      paint: Object.fromEntries(PAINT_PANELS.map((p) => [p, toNum(paint[p])]).filter(([, n]) => n !== null)),
      tyres: Object.fromEntries(
        TYRE_POSITIONS.map((p) => [p, { treadMm: toNum(tyres[p].tread), year: toNum(tyres[p].year) }]).filter(([, t]) => {
          const tyre = t as { treadMm: number | null; year: number | null };
          return tyre.treadMm !== null || tyre.year !== null;
        }),
      ),
      documents: { registration: docs.registration, owners: toNum(docs.owners), originalBook: docs.originalBook },
    };
    const out = new FormData();
    out.set("inspection", JSON.stringify(inspection));
    startTransition(() => formAction(out));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {/* Status */}
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${complete ? "border-gold/60 bg-gold/10" : "border-line bg-panel"}`}>
        <span>
          {complete ? (
            <strong className="text-gold-light">Complete: shows the “Royal Certified” badge once saved</strong>
          ) : (
            <>
              <strong>{score.rated} of {score.total}</strong> items checked. Every item, the inspector and the date are needed for the badge.
            </>
          )}
        </span>
        {score.rated > 0 && (
          <span className="text-mist">
            Score {score.score}/100 · {score.pass} pass · {score.attention} attention · {score.fail} fail
          </span>
        )}
      </div>
      {complete && score.fail > 0 && (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {score.fail} item(s) marked Fail. The report shows them openly next to the badge; fix them first if you prefer.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled label="Inspector name">
          <input value={inspectorName} onChange={(e) => setInspectorName(e.target.value)} maxLength={80} className="field" />
        </Labelled>
        <Labelled label="Inspection date">
          <input type="date" value={inspectedOn} onChange={(e) => setInspectedOn(e.target.value)} className="field" />
        </Labelled>
      </div>

      {INSPECTION_ITEMS.map((k) => (
        <fieldset key={k} className="rounded-xl border border-line bg-panel p-4">
          <legend className="sr-only">{ITEM_LABELS[k]}</legend>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-medium">{ITEM_LABELS[k]}</p>
            <div className="flex gap-1.5" role="radiogroup" aria-label={`${ITEM_LABELS[k]} result`}>
              {(Object.keys(STATUS_STYLES) as InspectionStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={statuses[k] === s}
                  onClick={() => setStatuses((prev) => ({ ...prev, [k]: prev[k] === s ? null : s }))}
                  className={`min-h-10 rounded-full border px-3.5 text-sm transition-colors ${statuses[k] === s ? STATUS_STYLES[s].on : "border-line text-cream/70 hover:border-cream/40"}`}
                >
                  {STATUS_STYLES[s].label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3">
            <LocalizedField name={`note-${k}`} label="Short note" defaultValue={initial.items[k].note} maxLength={500} hint={ITEM_HINTS[k] ?? "Optional"} />
          </div>

          {k === "paint" && (
            <Extra title="Paint thickness per panel (microns, optional)">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PAINT_PANELS.map((p) => (
                  <Labelled key={p} label={PANEL_LABELS[p]} small>
                    <input inputMode="decimal" value={paint[p]} onChange={(e) => setPaint((v) => ({ ...v, [p]: e.target.value }))} placeholder="µm" className="field" />
                  </Labelled>
                ))}
              </div>
            </Extra>
          )}

          {k === "tyres" && (
            <Extra title="Tread depth and tyre year (DOT date)">
              <div className="grid gap-3 sm:grid-cols-2">
                {TYRE_POSITIONS.map((p) => (
                  <div key={p} className="grid grid-cols-[1fr_6rem_6rem] items-end gap-2">
                    <span className="pb-3 text-sm">{TYRE_LABELS[p]}</span>
                    <Labelled label="Tread mm" small>
                      <input inputMode="decimal" value={tyres[p].tread} onChange={(e) => setTyres((v) => ({ ...v, [p]: { ...v[p], tread: e.target.value } }))} className="field" />
                    </Labelled>
                    <Labelled label="Year" small>
                      <input inputMode="numeric" value={tyres[p].year} onChange={(e) => setTyres((v) => ({ ...v, [p]: { ...v[p], year: e.target.value } }))} className="field" />
                    </Labelled>
                  </div>
                ))}
              </div>
            </Extra>
          )}

          {k === "documents" && (
            <Extra title="Document check">
              <div className="grid gap-3 sm:grid-cols-3">
                <YesNo label="Registration (CR) checked" value={docs.registration} onChange={(v) => setDocs((d) => ({ ...d, registration: v }))} />
                <Labelled label="Number of owners" small>
                  <input inputMode="numeric" value={docs.owners} onChange={(e) => setDocs((d) => ({ ...d, owners: e.target.value }))} className="field" />
                </Labelled>
                <YesNo label="Original book available" value={docs.originalBook} onChange={(v) => setDocs((d) => ({ ...d, originalBook: v }))} />
              </div>
            </Extra>
          )}

          <ItemPhotos
            folder={folder}
            label={ITEM_LABELS[k]}
            photos={photos[k]}
            onChange={(next) => setPhotos((prev) => ({ ...prev, [k]: typeof next === "function" ? next(prev[k]) : next }))}
            onBusy={(d) => setUploads((n) => n + d)}
          />
        </fieldset>
      ))}

      {showMessage && (
        <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${state.ok ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" : "border-red-400/30 bg-red-500/10 text-red-200"}`}>
          {state.ok ? (state.complete ? "Inspection saved. The vehicle is now Royal Certified." : "Inspection saved (not complete yet, so no badge).") : state.message}
        </p>
      )}
      {deleteMsg && <p className="text-sm text-red-200">{deleteMsg}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving || uploads > 0} className="btn btn-gold flex-[2] disabled:opacity-60 sm:flex-none sm:px-10">
          <span className="btn-label">{saving ? "Saving…" : uploads > 0 ? "Uploading photos…" : "Save inspection"}</span>
        </button>
        {initial.updatedAt && (
          <button
            type="button"
            disabled={deleting}
            onClick={() => {
              if (!confirm("Delete this inspection report and its photos? The Royal Certified badge will be removed.")) return;
              startDelete(async () => {
                const r = await deleteInspection(initial.vehicleId);
                if (r.ok) location.reload();
                else setDeleteMsg(r.message ?? "Could not delete.");
              });
            }}
            className="btn btn-ghost flex-1 sm:flex-none"
          >
            <span className="btn-label">{deleting ? "Deleting…" : "Delete report"}</span>
          </button>
        )}
      </div>
    </form>
  );
}

function Labelled({ label, small, children }: { label: string; small?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className={`mb-1.5 block text-mist ${small ? "text-xs" : "text-sm"}`}>{label}</span>
      {children}
    </label>
  );
}

function Extra({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-4 rounded-lg border border-line/70 p-3">
      <p className="mb-3 text-xs font-semibold tracking-[0.15em] text-gold uppercase">{title}</p>
      {children}
    </div>
  );
}

function YesNo({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean | null) => void }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs text-mist">{label}</span>
      <div className="flex gap-1.5">
        {([true, false] as const).map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={value === v}
            onClick={() => onChange(value === v ? null : v)}
            className={`min-h-11 flex-1 rounded-lg border text-sm ${value === v ? "border-gold bg-gold/15 text-gold-light" : "border-line text-cream/70"}`}
          >
            {v ? "Yes" : "No"}
          </button>
        ))}
      </div>
    </div>
  );
}

function ItemPhotos({
  folder,
  label,
  photos,
  onChange,
  onBusy,
}: {
  folder: string;
  label: string;
  photos: string[];
  onChange: (next: string[] | ((prev: string[]) => string[])) => void;
  onBusy: (delta: number) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(0);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = [...files].slice(0, Math.max(0, 12 - photos.length));
    setBusy((n) => n + list.length);
    onBusy(list.length);
    await Promise.all(
      list.map(async (file) => {
        try {
          const url = await uploadImageToMedia(file, folder);
          onChange((prev) => [...prev, url]);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Upload failed");
        } finally {
          setBusy((n) => n - 1);
          onBusy(-1);
        }
      }),
    );
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        {photos.map((src, i) => (
          <div key={src} className="relative h-16 w-20 overflow-hidden rounded-md border border-line">
            <img src={src} alt={`${label} photo ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange((prev) => prev.filter((p) => p !== src))}
              aria-label={`Remove ${label} photo ${i + 1}`}
              className="absolute top-0.5 right-0.5 grid h-6 w-6 place-items-center rounded-full bg-ink/80 text-cream"
            >
              <IconTrash width={13} height={13} />
            </button>
          </div>
        ))}
        {busy > 0 && <span className="text-xs text-mist">Uploading {busy}…</span>}
        {photos.length < 12 && (
          <button type="button" onClick={() => inputRef.current?.click()} className="flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-line px-3 text-sm text-cream/75 hover:border-gold">
            <IconUpload width={16} height={16} />
            Add photos
          </button>
        )}
        <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
      </div>
      {error && <p className="mt-1.5 text-sm text-red-300">{error}</p>}
    </div>
  );
}
