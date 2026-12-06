import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getInboxItem, STATUS_LABEL, TYPE_LABEL } from "@/lib/admin/inbox";
import { formatDate } from "@/lib/format";
import { STATUS_STYLE, TYPE_STYLE } from "@/components/admin/inbox/styles";
import QuickContact from "@/components/admin/inbox/QuickContact";
import RequestControls from "@/components/admin/inbox/RequestControls";
import { IconArrowUp, IconExternal } from "@/components/admin/icons";

export const metadata: Metadata = { title: "Request" };

const LANG: Record<string, string> = { en: "English", si: "Sinhala", ta: "Tamil" };

export default async function InboxItemPage({ params }: PageProps<"/admin/inbox/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getInboxItem(id);
  if (!r) notFound();

  const waMessage = `Hello ${r.name.split(" ")[0]}, this is Royal Auto Lanka about your ${TYPE_LABEL[r.type].toLowerCase()} request.`;

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/inbox" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mist hover:text-cream">
        <IconArrowUp width={15} height={15} className="-rotate-90" /> Inbox
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-2.5 py-0.5 text-xs ${TYPE_STYLE[r.type]}`}>{TYPE_LABEL[r.type]}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
        <span className="text-xs text-mist">Received {formatDate(r.createdAt, "en", "medium")} · replied in {LANG[r.locale] ?? r.locale}</span>
      </div>
      <h1 className="font-display text-3xl tracking-[0.04em]">{r.name}</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-panel/60 p-5">
            <p className="text-lg">{r.phone}</p>
            {r.email && <a href={`mailto:${r.email}`} className="text-sm text-gold hover:underline">{r.email}</a>}
            <div className="mt-4 flex flex-wrap gap-2">
              <QuickContact phone={r.phone} message={waMessage} />
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-panel/60 p-5">
            <h2 className="mb-3 text-sm font-medium text-gold-light">Details</h2>
            <dl className="divide-y divide-line text-sm">
              {r.rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[9rem_1fr] gap-3 py-2.5">
                  <dt className="text-mist">{k}</dt>
                  <dd className="whitespace-pre-line">{v}</dd>
                </div>
              ))}
            </dl>
            {r.vehicle && (
              <a href={`/en/inventory/${r.vehicle.slug}`} target="_blank" className="mt-3 inline-flex items-center gap-1.5 text-sm text-gold hover:underline">
                {r.vehicle.title} <IconExternal width={14} height={14} />
              </a>
            )}
            {r.type === "test_drive" && (
              <a href={`/en/test-drive/${r.token}`} target="_blank" className="mt-2 ml-4 inline-flex items-center gap-1.5 text-sm text-mist hover:text-cream">
                Customer’s status page <IconExternal width={14} height={14} />
              </a>
            )}
          </section>

          {r.photos.length > 0 && (
            <section className="rounded-2xl border border-line bg-panel/60 p-5">
              <h2 className="mb-3 text-sm font-medium text-gold-light">Photos ({r.photos.length})</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {r.photos.map((p, i) => (
                  <a key={p.path} href={p.url} target="_blank" rel="noopener noreferrer" className="block aspect-[4/3] overflow-hidden rounded-lg border border-line bg-ink">
                    {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived signed URL */}
                    <img src={p.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
              <p className="mt-2 text-xs text-mist">Tap a photo to open it full size. Links expire after an hour; reload the page for new ones.</p>
            </section>
          )}
        </div>

        <aside className="rounded-2xl border border-line bg-panel/60 p-5 lg:self-start">
          <RequestControls key={`${r.status}:${r.notes}:${r.bookingStatus}`} id={r.id} status={r.status} notes={r.notes} bookingStatus={r.bookingStatus} />
        </aside>
      </div>
    </div>
  );
}
