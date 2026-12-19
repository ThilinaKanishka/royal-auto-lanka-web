"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { deleteServiceRecord, saveServiceRecord, type BookFormState } from "@/app/admin/actions/service-books";
import type { ServiceRecord } from "@/lib/service-books";
import { Field } from "../ui";

const lkr = (n: number) => `Rs. ${n.toLocaleString("en-LK", { maximumFractionDigits: 2 })}`;

function RecordForm({ bookId, record, today, onDone }: { bookId: string; record: ServiceRecord | null; today: string; onDone: () => void }) {
  const [state, formAction, saving] = useActionState<BookFormState, FormData>(saveServiceRecord.bind(null, bookId, record?.id ?? null), {});
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const err = state.errors ?? {};

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      onDone();
    }
  }, [state, onDone]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-4 rounded-xl border border-line bg-panel p-4">
      {state.message && !state.ok && <p role="alert" className="text-sm text-red-300">{state.message}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Date" required error={err.service_date}>
          <input type="date" name="service_date" defaultValue={record?.serviceDate ?? today} className="field" />
        </Field>
        <Field label="Odometer (km)" error={err.km}>
          <input name="km" defaultValue={record?.km ?? ""} inputMode="numeric" className="field" placeholder="e.g. 58200" />
        </Field>
        <Field label="Cost (Rs.)" error={err.cost}>
          <input name="cost" defaultValue={record?.cost ?? ""} inputMode="decimal" className="field" placeholder="e.g. 18500" />
        </Field>
      </div>
      <Field label="Work done" required error={err.work_done}>
        <textarea name="work_done" defaultValue={record?.workDone ?? ""} rows={3} maxLength={1000} className="field min-h-20 leading-relaxed" placeholder="e.g. Engine oil and filter, air filter, brake check" />
      </Field>
      <Field label="Garage" error={err.garage}>
        <input name="garage" defaultValue={record?.garage ?? ""} maxLength={100} className="field" placeholder="e.g. Royal Auto Lanka service centre" />
      </Field>
      <details className="rounded-xl border border-line px-4 py-3">
        <summary className="cursor-pointer text-sm text-mist">Also set the next service (optional)</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="Next service date" error={err.next_service_date}>
            <input type="date" name="next_service_date" className="field" />
          </Field>
          <Field label="Next service at (km)" error={err.next_service_km}>
            <input name="next_service_km" inputMode="numeric" className="field" />
          </Field>
        </div>
      </details>
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn btn-gold min-h-11 px-6 disabled:opacity-60">
          <span className="btn-label">{saving ? "Saving…" : record ? "Save record" : "Add record"}</span>
        </button>
        <button type="button" onClick={onDone} className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Cancel</span>
        </button>
      </div>
    </form>
  );
}

export default function RecordsManager({ bookId, records, today }: { bookId: string; records: ServiceRecord[]; today: string }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const close = () => setEditing(null);

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-300">{error}</p>}
      {editing === "new" ? (
        <RecordForm bookId={bookId} record={null} today={today} onDone={close} />
      ) : (
        <button type="button" onClick={() => setEditing("new")} className="btn btn-gold min-h-11 px-5">
          <span className="btn-label">Add service record</span>
        </button>
      )}
      {records.length === 0 && editing !== "new" && <p className="text-sm text-mist">No service records yet.</p>}
      <ul className="space-y-2">
        {records.map((r) =>
          editing === r.id ? (
            <li key={r.id}>
              <RecordForm bookId={bookId} record={r} today={today} onDone={close} />
            </li>
          ) : (
            <li key={r.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-line bg-panel p-3 sm:p-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {r.serviceDate}
                  {r.km !== null && <span className="text-mist"> · {r.km.toLocaleString("en-LK")} km</span>}
                  {r.cost !== null && <span className="text-mist"> · {lkr(r.cost)}</span>}
                </p>
                <p className="mt-1 text-sm whitespace-pre-line">{r.workDone}</p>
                {r.garage && <p className="mt-1 text-xs text-mist">{r.garage}</p>}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditing(r.id)} className="btn btn-ghost min-h-10 px-4">
                  <span className="btn-label">Edit</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (!confirm("Delete this service record?")) return;
                    start(async () => {
                      const res = await deleteServiceRecord(bookId, r.id);
                      setError(res.ok ? null : (res.message ?? "Could not delete."));
                    });
                  }}
                  className="btn btn-ghost min-h-10 px-4 text-red-300"
                >
                  <span className="btn-label">Delete</span>
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
