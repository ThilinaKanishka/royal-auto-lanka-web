"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveTestDriveSettings, setBookingStatus } from "@/app/admin/actions/calculators";
import type { AdminBooking } from "@/lib/admin/calculators";
import { formatDate, formatTime } from "@/lib/format";
import { whatsappNumber, type BookingStatus } from "@/lib/requests";
import type { TestDriveSettings } from "@/lib/test-drive";
import { EmptyState, FilterChips, Notice, Section } from "./ui";
import { IconCheck, IconClose, IconExternal, IconPhone, IconWhatsApp } from "./icons";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const BADGE: Record<BookingStatus, string> = {
  pending: "bg-amber-500/20 text-amber-100",
  confirmed: "bg-emerald-500/20 text-emerald-100",
  cancelled: "bg-red-500/15 text-red-200",
};

export default function TestDrivesAdmin({ bookings, settings }: { bookings: AdminBooking[]; settings: TestDriveSettings }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState<"active" | BookingStatus>("active");

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setMsg(null);
    start(async () => {
      const res = await fn();
      setMsg({ ok: res.ok, text: res.message ?? (res.ok ? "Saved." : "Could not save") });
      if (res.ok) router.refresh();
    });
  };

  const shown = bookings.filter((b) => (filter === "active" ? b.bookingStatus !== "cancelled" : b.bookingStatus === filter));
  const byDate = new Map<string, AdminBooking[]>();
  for (const b of shown) byDate.set(b.date, [...(byDate.get(b.date) ?? []), b]);
  const counts = { pending: bookings.filter((b) => b.bookingStatus === "pending").length };

  return (
    <div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      <Section title="Upcoming test drives" description="New bookings are “pending” until you confirm them. Confirming emails the customer when they gave an email address; their status link always shows the latest status.">
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { key: "active", label: "Pending & confirmed" },
            { key: "pending", label: "Pending", count: counts.pending },
            { key: "confirmed", label: "Confirmed" },
            { key: "cancelled", label: "Cancelled" },
          ]}
        />
        {byDate.size === 0 ? (
          <EmptyState>No test drives here.</EmptyState>
        ) : (
          <div className="mt-4 space-y-6">
            {[...byDate].map(([date, list]) => (
              <div key={date}>
                <h3 className="mb-2 text-sm font-medium text-gold-light">{formatDate(date, "en", "full")}</h3>
                <ul className="space-y-2">
                  {list.map((b) => (
                    <li key={b.id} className="rounded-xl border border-line bg-panel/60 p-3 sm:p-4">
                      <div className="flex flex-wrap items-start gap-3">
                        <span className="w-20 shrink-0 font-display text-lg">{formatTime(b.time, "en")}</span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">
                            {b.vehicleSlug ? (
                              <a href={`/en/inventory/${b.vehicleSlug}`} target="_blank" className="hover:text-gold">{b.vehicle}</a>
                            ) : (
                              b.vehicle
                            )}
                          </p>
                          <p className="text-sm text-cream/80">
                            {b.name} · {b.phone}
                            {b.email ? ` · ${b.email}` : ""}
                          </p>
                          {b.notes && <p className="mt-1 text-sm text-mist">“{b.notes}”</p>}
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-xs capitalize ${BADGE[b.bookingStatus]}`}>{b.bookingStatus}</span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {b.bookingStatus !== "confirmed" && (
                          <button type="button" disabled={pending} onClick={() => run(() => setBookingStatus(b.id, "confirmed"))} className="btn btn-gold min-h-10 px-4 disabled:opacity-60">
                            <IconCheck width={16} height={16} /> <span className="btn-label">Confirm</span>
                          </button>
                        )}
                        {b.bookingStatus !== "cancelled" && (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => confirm(`Cancel ${b.name}’s test drive?`) && run(() => setBookingStatus(b.id, "cancelled"))}
                            className="btn btn-ghost min-h-10 px-4 disabled:opacity-60"
                          >
                            <IconClose width={16} height={16} /> <span className="btn-label">Cancel</span>
                          </button>
                        )}
                        <a href={`tel:${b.phone.replace(/[^\d+]/g, "")}`} className="btn btn-ghost min-h-10 px-4">
                          <IconPhone width={16} height={16} /> <span className="btn-label">Call</span>
                        </a>
                        <a href={`https://wa.me/${whatsappNumber(b.phone)}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost min-h-10 px-4">
                          <IconWhatsApp width={16} height={16} /> <span className="btn-label">WhatsApp</span>
                        </a>
                        <a href={`/en/test-drive/${b.token}`} target="_blank" className="btn btn-ghost min-h-10 px-4">
                          <IconExternal width={16} height={16} /> <span className="btn-label">Customer’s page</span>
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Section>

      <SettingsForm settings={settings} pending={pending} onSave={(s) => run(() => saveTestDriveSettings(s))} />
    </div>
  );
}

function SettingsForm({ settings, pending, onSave }: { settings: TestDriveSettings; pending: boolean; onSave: (s: TestDriveSettings) => void }) {
  const [hours, setHours] = useState(settings.hours);
  const [slot, setSlot] = useState(String(settings.slotMinutes));
  const [ahead, setAhead] = useState(String(settings.daysAhead));
  const [blocked, setBlocked] = useState(settings.blockedDates);
  const [newDate, setNewDate] = useState("");

  return (
    <Section title="Booking settings" description="Opening hours for test drives, how long each slot is, and days with no test drives (holidays, Poya days …).">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ hours, slotMinutes: Number(slot), daysAhead: Number(ahead), blockedDates: blocked });
        }}
      >
        <div className="space-y-2">
          {DAYS.map((day, d) => {
            const h = hours[String(d)];
            return (
              <div key={day} className="flex flex-wrap items-center gap-3 rounded-lg border border-line px-3 py-2">
                <label className="flex w-36 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!!h}
                    onChange={(e) => setHours({ ...hours, [String(d)]: e.target.checked ? ["09:00", "17:00"] : null })}
                    className="h-4 w-4 accent-[#b59a6e]"
                  />
                  {day}
                </label>
                {h ? (
                  <span className="flex items-center gap-2 text-sm">
                    <input type="time" value={h[0]} onChange={(e) => setHours({ ...hours, [String(d)]: [e.target.value, h[1]] })} className="field min-h-9 w-32 py-1" aria-label={`${day} opens`} />
                    to
                    <input type="time" value={h[1]} onChange={(e) => setHours({ ...hours, [String(d)]: [h[0], e.target.value] })} className="field min-h-9 w-32 py-1" aria-label={`${day} closes`} />
                  </span>
                ) : (
                  <span className="text-sm text-mist">No test drives</span>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-mist">Slot length (minutes)</span>
            <select value={slot} onChange={(e) => setSlot(e.target.value)} className="field">
              {[15, 20, 30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>{m} minutes</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-mist">Bookable days ahead</span>
            <input value={ahead} onChange={(e) => setAhead(e.target.value)} inputMode="numeric" className="field" />
          </label>
        </div>
        <div className="mt-4">
          <span className="mb-1 block text-xs text-mist">Blocked dates</span>
          <div className="flex flex-wrap items-center gap-2">
            {blocked.map((d) => (
              <span key={d} className="inline-flex items-center gap-1 rounded-full border border-line py-1 pr-1 pl-3 text-sm">
                {formatDate(d, "en", "medium")}
                <button type="button" aria-label={`Unblock ${d}`} onClick={() => setBlocked(blocked.filter((x) => x !== d))} className="grid h-6 w-6 place-items-center rounded-full hover:bg-cream/10">
                  <IconClose width={13} height={13} />
                </button>
              </span>
            ))}
            <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="field min-h-9 w-44 py-1" aria-label="Date to block" />
            <button
              type="button"
              disabled={!newDate}
              onClick={() => {
                if (!blocked.includes(newDate)) setBlocked([...blocked, newDate].sort());
                setNewDate("");
              }}
              className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-gold disabled:opacity-40"
            >
              Block date
            </button>
          </div>
        </div>
        <button type="submit" disabled={pending} className="btn btn-gold mt-5 min-h-11 px-6 disabled:opacity-60">
          <span className="btn-label">{pending ? "Saving…" : "Save settings"}</span>
        </button>
      </form>
    </Section>
  );
}
