"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteRequest, saveRequestNotes, setRequestStatus } from "@/app/admin/actions/inbox";
import { setBookingStatus } from "@/app/admin/actions/calculators";
import { REQUEST_STATUSES, type BookingStatus, type RequestStatus } from "@/lib/requests";
import { Notice } from "../ui";
import { STATUS_STYLE } from "./styles";

const LABEL: Record<RequestStatus, string> = { new: "New", contacted: "Contacted", in_progress: "In progress", done: "Done", rejected: "Rejected" };

export default function RequestControls({ id, status, notes, bookingStatus }: { id: string; status: RequestStatus; notes: string; bookingStatus: BookingStatus | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [text, setText] = useState(notes);
  const dirty = text !== notes;

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) => {
    setMsg(null);
    start(async () => {
      const res = await fn();
      if (res.message || !res.ok) setMsg({ ok: res.ok, text: res.message ?? "Could not save" });
      if (res.ok) {
        after?.();
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-5">
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      <div>
        <p className="mb-2 text-xs text-mist">Status</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Status">
          {REQUEST_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={status === s}
              disabled={pending}
              onClick={() => status !== s && run(() => setRequestStatus(id, s))}
              className={`min-h-10 rounded-full px-4 text-sm transition-colors ${status === s ? STATUS_STYLE[s] : "border border-line text-cream/70 hover:text-cream"}`}
            >
              {LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {bookingStatus && (
        <div>
          <p className="mb-2 text-xs text-mist">Test drive booking: <span className="text-cream capitalize">{bookingStatus}</span></p>
          <div className="flex flex-wrap gap-2">
            {bookingStatus !== "confirmed" && (
              <button type="button" disabled={pending} onClick={() => run(() => setBookingStatus(id, "confirmed"))} className="btn btn-gold min-h-10 px-4">
                <span className="btn-label">Confirm booking</span>
              </button>
            )}
            {bookingStatus !== "cancelled" && (
              <button type="button" disabled={pending} onClick={() => confirm("Cancel this test drive?") && run(() => setBookingStatus(id, "cancelled"))} className="btn btn-ghost min-h-10 px-4">
                <span className="btn-label">Cancel booking</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="notes" className="mb-2 block text-xs text-mist">Private notes (only admins see these)</label>
        <textarea id="notes" value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="e.g. Called on Monday, will send photos of 3 options" className="field" />
        <button type="button" disabled={pending || !dirty} onClick={() => run(() => saveRequestNotes(id, text))} className="btn btn-gold mt-2 min-h-10 px-5 disabled:opacity-50">
          <span className="btn-label">{dirty ? "Save notes" : "Notes saved"}</span>
        </button>
      </div>

      <div className="border-t border-line pt-4">
        <button
          type="button"
          disabled={pending}
          onClick={() => confirm("Delete this request and its photos? This can't be undone.") && run(() => deleteRequest(id), () => router.push("/admin/inbox"))}
          className="text-sm text-red-300 hover:underline"
        >
          Delete request
        </button>
      </div>
    </div>
  );
}
