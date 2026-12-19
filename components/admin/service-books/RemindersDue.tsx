"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { markReminderSent } from "@/app/admin/actions/service-books";
import type { ReminderKind } from "@/lib/service-books";

export type DueItem = {
  bookId: string;
  kind: ReminderKind;
  date: string;
  daysLeft: number;
  buyerName: string;
  vehicleName: string;
  phone: string;
  whatsappUrl: string;
  emailed: boolean;
  whatsappSent: boolean;
};

const KIND_LABELS: Record<ReminderKind, string> = { licence: "Revenue licence", insurance: "Insurance", service: "Service" };

function when(days: number) {
  if (days === 0) return "today";
  if (days > 0) return `in ${days} day${days === 1 ? "" : "s"}`;
  return `${-days} day${days === -1 ? "" : "s"} overdue`;
}

export default function RemindersDue({ items }: { items: DueItem[] }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showSent, setShowSent] = useState(false);
  const pending = items.filter((i) => !i.whatsappSent);
  const sent = items.filter((i) => i.whatsappSent);
  const shown = showSent ? [...pending, ...sent] : pending;

  function mark(i: DueItem, value: boolean) {
    start(async () => {
      const r = await markReminderSent(i.bookId, i.kind, i.date, value);
      setError(r.ok ? null : (r.message ?? "Could not update."));
    });
  }

  return (
    <div>
      {error && <p className="mb-3 text-sm text-red-300">{error}</p>}
      {pending.length === 0 && <p className="text-sm text-mist">Nothing due in the next 14 days.</p>}
      <ul className="space-y-2">
        {shown.map((i) => (
          <li key={`${i.bookId}-${i.kind}-${i.date}`} className={`flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel p-3 sm:p-4 ${i.whatsappSent ? "opacity-60" : ""}`}>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                <span className={i.daysLeft < 0 ? "text-red-300" : "text-gold"}>{KIND_LABELS[i.kind]}</span> · {i.date}{" "}
                <span className="text-mist">({when(i.daysLeft)})</span>
              </p>
              <p className="truncate text-sm">
                <Link href={`/admin/service-books/${i.bookId}`} className="underline-offset-2 hover:underline">
                  {i.buyerName}
                </Link>{" "}
                <span className="text-mist">· {i.vehicleName} · {i.phone}</span>
              </p>
              <p className="mt-0.5 text-xs text-mist">
                {i.emailed ? "Email sent" : "No email sent"}
                {i.whatsappSent && " · WhatsApp sent"}
              </p>
            </div>
            <div className="flex gap-2">
              {!i.whatsappSent && (
                <a href={i.whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={() => mark(i, true)} className="btn btn-gold min-h-11 px-4">
                  <span className="btn-label">WhatsApp</span>
                </a>
              )}
              <button type="button" disabled={busy} onClick={() => mark(i, !i.whatsappSent)} className="btn btn-ghost min-h-11 px-4">
                <span className="btn-label">{i.whatsappSent ? "Undo" : "Mark done"}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      {sent.length > 0 && (
        <button type="button" onClick={() => setShowSent((v) => !v)} className="mt-3 text-sm text-mist underline underline-offset-2">
          {showSent ? "Hide done reminders" : `Show ${sent.length} done reminder${sent.length === 1 ? "" : "s"}`}
        </button>
      )}
    </div>
  );
}
