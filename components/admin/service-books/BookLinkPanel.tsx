"use client";

import { useState, useTransition } from "react";
import { deleteServiceBook, emailBookLink, regenerateBookLink, setBookReminders } from "@/app/admin/actions/service-books";

export default function BookLinkPanel({
  bookId,
  url,
  whatsappUrl,
  hasEmail,
  remindersEnabled,
  buyerName,
}: {
  bookId: string;
  url: string;
  whatsappUrl: string;
  hasEmail: boolean;
  remindersEnabled: boolean;
  buyerName: string;
}) {
  const [busy, start] = useTransition();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function run(fn: () => Promise<{ ok: boolean; message?: string }>, okText?: string) {
    start(async () => {
      const r = await fn();
      setNote(r.ok ? (r.message || okText ? { ok: true, text: r.message ?? okText ?? "" } : null) : { ok: false, text: r.message ?? "Something went wrong." });
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNote({ ok: false, text: "Could not copy. Select the link and copy it by hand." });
    }
  }

  return (
    <section className="rounded-2xl border border-gold/30 bg-gold/5 p-4 sm:p-6">
      <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Buyer&apos;s private link</h2>
      <p className="mt-2 text-sm text-mist">No login needed. Anyone with this link can see the book, so send it only to {buyerName}.</p>
      <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="field mt-3 font-mono text-xs" aria-label="Private link" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className="btn btn-gold min-h-11 px-5">
          <span className="btn-label">{copied ? "Copied" : "Copy link"}</span>
        </button>
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Send on WhatsApp</span>
        </a>
        {hasEmail && (
          <button type="button" disabled={busy} onClick={() => run(() => emailBookLink(bookId))} className="btn btn-ghost min-h-11 px-5">
            <span className="btn-label">Email the link</span>
          </button>
        )}
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Open</span>
        </a>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <span className={`mr-auto text-sm ${remindersEnabled ? "text-emerald-300" : "text-mist"}`}>
          {remindersEnabled ? "Reminders are on" : "Reminders are off"}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => setBookReminders(bookId, !remindersEnabled), remindersEnabled ? "Reminders turned off." : "Reminders turned on.")}
          className="btn btn-ghost min-h-11 px-4"
        >
          <span className="btn-label">{remindersEnabled ? "Turn reminders off" : "Turn reminders on"}</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (!confirm("Make a new link? The old link will stop working at once.")) return;
            run(() => regenerateBookLink(bookId), "New link made. Send it to the buyer again.");
          }}
          className="btn btn-ghost min-h-11 px-4"
        >
          <span className="btn-label">New link</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (!confirm(`Delete ${buyerName}'s service book and all its records? The link will stop working.`)) return;
            run(() => deleteServiceBook(bookId));
          }}
          className="btn btn-ghost min-h-11 px-4 text-red-300"
        >
          <span className="btn-label">Delete book</span>
        </button>
      </div>
      {note && (
        <p role={note.ok ? "status" : "alert"} className={`mt-3 text-sm ${note.ok ? "text-emerald-300" : "text-red-300"}`}>
          {note.text}
        </p>
      )}
    </section>
  );
}
