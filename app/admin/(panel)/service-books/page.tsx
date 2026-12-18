/* eslint-disable @next/next/no-img-element -- small admin thumbnails */
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { getDueReminderItems, listServiceBooks } from "@/lib/admin/service-books";
import { todayInColombo } from "@/lib/format";
import { upcomingDates } from "@/lib/service-books";
import RemindersDue from "@/components/admin/service-books/RemindersDue";
import { EmptyState, Notice, PageHeader, Section } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Service books" };

export default async function ServiceBooksPage({ searchParams }: PageProps<"/admin/service-books">) {
  await requireAdmin();
  const { deleted } = await searchParams;
  let books: Awaited<ReturnType<typeof listServiceBooks>> = [];
  let loadError: string | null = null;
  try {
    books = await listServiceBooks();
  } catch (e) {
    loadError = e instanceof Error ? e.message : "unknown error";
  }
  const due = await getDueReminderItems(books);
  const today = todayInColombo();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Service books" addHref="/admin/service-books/new" addLabel="New service book" />
      {deleted && <Notice>Service book deleted.</Notice>}
      {loadError && <Notice tone="error">Could not load service books: {loadError}</Notice>}

      <Section
        title={`Reminders due${due.filter((d) => !d.whatsappSent).length ? ` (${due.filter((d) => !d.whatsappSent).length})` : ""}`}
        description="Revenue licence, insurance and service dates in the next 14 days. Buyers with an email also get an automatic email. Tap WhatsApp to send the reminder from your phone."
      >
        <RemindersDue items={due} />
      </Section>

      <Section title={`All service books (${books.length})`} description="Make one when a vehicle is sold: open the vehicle and use “Create service book”, or use the button above.">
        {books.length === 0 ? (
          <EmptyState>No service books yet.</EmptyState>
        ) : (
          <ul className="space-y-2">
            {books.map((b) => {
              const next = upcomingDates(b, today).find((d) => d.daysLeft >= 0);
              return (
                <li key={b.id}>
                  <Link href={`/admin/service-books/${b.id}`} className="flex items-center gap-3 rounded-xl border border-line bg-panel p-3 transition-colors hover:border-gold/50">
                    {b.vehicleImage ? (
                      <img src={b.vehicleImage} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="h-12 w-16 shrink-0 rounded-lg bg-cream/5" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{b.buyerName}</span>
                      <span className="block truncate text-sm text-mist">
                        {b.vehicleYear ? `${b.vehicleYear} ` : ""}
                        {b.vehicleName} · sold {b.saleDate}
                      </span>
                    </span>
                    <span className="hidden text-right text-xs text-mist sm:block">
                      {next ? `Next: ${next.kind} ${next.date}` : "No upcoming dates"}
                      <br />
                      {b.remindersEnabled ? "Reminders on" : "Reminders off"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}
