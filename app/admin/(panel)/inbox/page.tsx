import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listInbox, STATUS_LABEL, TYPE_LABEL } from "@/lib/admin/inbox";
import { formatDate } from "@/lib/format";
import { REQUEST_STATUSES, REQUEST_TYPES } from "@/lib/requests";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { STATUS_STYLE, TYPE_STYLE } from "@/components/admin/inbox/styles";
import QuickContact from "@/components/admin/inbox/QuickContact";
import { IconSearch } from "@/components/admin/icons";

export const metadata: Metadata = { title: "Inbox" };

const chip = (on: boolean) =>
  `shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${on ? "border-gold bg-gold/15 text-gold-light" : "border-line text-cream/70 hover:text-cream"}`;

export default async function InboxPage({ searchParams }: PageProps<"/admin/inbox">) {
  await requireAdmin();
  const sp = await searchParams;
  const type = typeof sp.type === "string" ? sp.type : "";
  const status = typeof sp.status === "string" ? sp.status : "open";
  const q = typeof sp.q === "string" ? sp.q : "";
  const { items, byStatus, newByType } = await listInbox({ type, status, q });

  const href = (p: { type?: string; status?: string }) => {
    const u = new URLSearchParams();
    const t = p.type ?? type;
    const s = p.status ?? status;
    if (t) u.set("type", t);
    if (s && s !== "open") u.set("status", s);
    if (q) u.set("q", q);
    const str = u.toString();
    return `/admin/inbox${str ? `?${str}` : ""}`;
  };
  const openCount = (byStatus.new ?? 0) + (byStatus.contacted ?? 0) + (byStatus.in_progress ?? 0);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Inbox" />
      <p className="-mt-3 mb-5 text-sm text-mist">Every Find a Vehicle, Sell, auction sheet and test drive request sent on the website.</p>

      <div className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href({ type: "" })} className={chip(!type)}>All types</Link>
        {REQUEST_TYPES.map((t) => (
          <Link key={t} href={href({ type: t })} className={chip(type === t)}>
            {TYPE_LABEL[t]}
            {newByType[t] ? <span className="ml-1.5 rounded-full bg-gold px-1.5 text-xs text-ink">{newByType[t]}</span> : null}
          </Link>
        ))}
      </div>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href({ status: "open" })} className={chip(status === "open")}>Open <span className="text-mist">{openCount}</span></Link>
        {REQUEST_STATUSES.map((s) => (
          <Link key={s} href={href({ status: s })} className={chip(status === s)}>
            {STATUS_LABEL[s]} <span className="text-mist">{byStatus[s] ?? 0}</span>
          </Link>
        ))}
        <Link href={href({ status: "all" })} className={chip(status === "all")}>All</Link>
      </div>

      <form className="relative mb-4" action="/admin/inbox">
        {type && <input type="hidden" name="type" value={type} />}
        {status !== "open" && <input type="hidden" name="status" value={status} />}
        <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mist" />
        <input type="search" name="q" defaultValue={q} placeholder="Search by name or phone" aria-label="Search requests" className="field pl-11" />
      </form>

      {items.length === 0 ? (
        <EmptyState>No requests here.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {items.map((r) => (
            <li key={r.id} className={`flex items-center gap-3 rounded-xl border bg-panel/60 p-3 sm:p-4 ${r.status === "new" ? "border-gold/40" : "border-line"}`}>
              <Link href={`/admin/inbox/${r.id}`} className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2 py-0.5 text-[0.7rem] ${TYPE_STYLE[r.type]}`}>{TYPE_LABEL[r.type]}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[0.7rem] ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                  {r.bookingStatus && <span className="text-[0.7rem] text-mist capitalize">booking {r.bookingStatus}</span>}
                  <span className="ml-auto text-xs text-mist">{formatDate(r.createdAt, "en", "medium")}</span>
                </div>
                <p className="mt-1.5 truncate font-medium">
                  {r.name} <span className="font-normal text-mist">· {r.phone}</span>
                </p>
                <p className="truncate text-sm text-cream/70">{r.summary || "–"}{r.hasNotes ? " · 📝" : ""}</p>
              </Link>
              <div className="flex shrink-0 gap-1.5">
                <QuickContact phone={r.phone} compact />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
