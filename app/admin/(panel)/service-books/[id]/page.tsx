/* eslint-disable @next/next/no-img-element -- small admin thumbnail */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { buyerWhatsappUrl, getDueReminderItems, getServiceBookForAdmin } from "@/lib/admin/service-books";
import { serviceBookUrl, welcomeWhatsappText } from "@/lib/data/service-books";
import { todayInColombo } from "@/lib/format";
import { upcomingDates } from "@/lib/service-books";
import BookLinkPanel from "@/components/admin/service-books/BookLinkPanel";
import RecordsManager from "@/components/admin/service-books/RecordsManager";
import RemindersDue from "@/components/admin/service-books/RemindersDue";
import { Notice, Section } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Service book" };

const KIND_LABELS = { licence: "Revenue licence expiry", insurance: "Insurance expiry", service: "Next service" } as const;

export default async function ServiceBookPage({ params, searchParams }: PageProps<"/admin/service-books/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { saved } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const found = await getServiceBookForAdmin(id);
  if (!found) notFound();
  const { book, records } = found;
  const today = todayInColombo();
  const [due, welcome] = await Promise.all([getDueReminderItems([book]), welcomeWhatsappText(book)]);
  const dates = upcomingDates(book, today);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        {book.vehicleImage && <img src={book.vehicleImage} alt="" className="h-16 w-24 rounded-lg object-cover" />}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">{book.buyerName}</h1>
          <p className="text-sm text-mist">
            {book.vehicleYear ? `${book.vehicleYear} ` : ""}
            {book.vehicleName} · sold {book.saleDate} · {book.buyerPhone}
            {book.buyerEmail ? ` · ${book.buyerEmail}` : ""}
          </p>
        </div>
        <Link href={`/admin/service-books/${book.id}/edit`} className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Edit details</span>
        </Link>
      </div>

      {saved === "new" && <Notice>Service book created. Send the private link to the buyer below.</Notice>}
      {saved === "1" && <Notice>Saved.</Notice>}

      <BookLinkPanel
        bookId={book.id}
        url={serviceBookUrl(book)}
        whatsappUrl={buyerWhatsappUrl(book.buyerPhone, welcome)}
        hasEmail={Boolean(book.buyerEmail)}
        remindersEnabled={book.remindersEnabled}
        buyerName={book.buyerName}
      />

      <Section title="Dates">
        {dates.length === 0 && !book.nextServiceKm ? (
          <p className="text-sm text-mist">No dates yet. Add the licence, insurance and next service dates with “Edit details”.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-3">
            {dates.map((d) => (
              <li key={d.kind} className="rounded-xl border border-line bg-panel p-3">
                <p className="text-xs text-mist">{KIND_LABELS[d.kind]}</p>
                <p className={`font-medium ${d.daysLeft < 0 ? "text-red-300" : d.daysLeft <= 14 ? "text-gold" : ""}`}>{d.date}</p>
                {d.kind === "service" && book.nextServiceKm && <p className="text-xs text-mist">or {book.nextServiceKm.toLocaleString("en-LK")} km</p>}
              </li>
            ))}
            {!book.nextServiceDate && book.nextServiceKm && (
              <li className="rounded-xl border border-line bg-panel p-3">
                <p className="text-xs text-mist">Next service</p>
                <p className="font-medium">{book.nextServiceKm.toLocaleString("en-LK")} km</p>
              </li>
            )}
          </ul>
        )}
        {due.length > 0 && (
          <div className="mt-4">
            <RemindersDue items={due} />
          </div>
        )}
      </Section>

      <Section title={`Service history (${records.length})`}>
        <RecordsManager bookId={book.id} records={records} today={today} />
      </Section>
    </div>
  );
}
