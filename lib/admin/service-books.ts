import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { todayInColombo } from "@/lib/format";
import { reminderWhatsappText } from "@/lib/data/service-books";
import {
  BOOK_COLUMNS,
  OVERDUE_DAYS_SHOWN,
  RECORD_COLUMNS,
  dueReminders,
  rowToBook,
  rowToRecord,
  whatsappPhone,
  type BookRow,
  type RecordRow,
  type ServiceBook,
  type ServiceRecord,
} from "@/lib/service-books";
import type { DueItem } from "@/components/admin/service-books/RemindersDue";
import type { SoldVehicleOption } from "@/components/admin/service-books/BookForm";

/** WhatsApp chat with the buyer (not with the dealer), with a message */
export function buyerWhatsappUrl(phone: string, text: string) {
  return `https://wa.me/${whatsappPhone(phone)}?text=${encodeURIComponent(text)}`;
}

export async function listServiceBooks(): Promise<ServiceBook[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("service_books").select(BOOK_COLUMNS).order("sale_date", { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  return ((data ?? []) as BookRow[]).map(rowToBook);
}

export async function getServiceBookForAdmin(id: string): Promise<{ book: ServiceBook; records: ServiceRecord[] } | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("service_books").select(BOOK_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return null;
  const { data: rows } = await supabase.from("service_records").select(RECORD_COLUMNS).eq("book_id", id).order("service_date", { ascending: false }).limit(500);
  return { book: rowToBook(data as BookRow), records: ((rows ?? []) as RecordRow[]).map(rowToRecord) };
}

export async function listBooksForVehicle(vehicleId: string): Promise<ServiceBook[]> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("service_books").select(BOOK_COLUMNS).eq("vehicle_id", vehicleId).order("sale_date", { ascending: false });
  return ((data ?? []) as BookRow[]).map(rowToBook);
}

/** Every reminder from 14 days before its date to 30 days after, for the books with reminders on */
export async function getDueReminderItems(books: ServiceBook[]): Promise<DueItem[]> {
  const today = todayInColombo();
  const due = books.flatMap((book) => dueReminders(book, today, OVERDUE_DAYS_SHOWN).map((r) => ({ book, r })));
  if (due.length === 0) return [];
  const supabase = await createSessionClient();
  const { data: sentRows } = await supabase
    .from("service_reminders_sent")
    .select("book_id, kind, due_date, emailed_at, whatsapp_sent_at")
    .in("book_id", [...new Set(due.map((d) => d.book.id))]);
  const sent = new Map((sentRows ?? []).map((s) => [`${s.book_id}|${s.kind}|${s.due_date}`, s]));
  const items = await Promise.all(
    due.map(async ({ book, r }) => {
      const s = sent.get(`${book.id}|${r.kind}|${r.date}`);
      return {
        bookId: book.id,
        kind: r.kind,
        date: r.date,
        daysLeft: r.daysLeft,
        buyerName: book.buyerName,
        vehicleName: book.vehicleName,
        phone: book.buyerPhone,
        whatsappUrl: buyerWhatsappUrl(book.buyerPhone, await reminderWhatsappText(book, r.kind, r.date)),
        emailed: Boolean(s?.emailed_at),
        whatsappSent: Boolean(s?.whatsapp_sent_at),
      } satisfies DueItem;
    }),
  );
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

/** Sold vehicles to pick from when making a book */
export async function listSoldVehicles(): Promise<SoldVehicleOption[]> {
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("vehicles")
    .select("id, brand, model, manufacture_year, images, sold_at")
    .eq("sold", true)
    .order("sold_at", { ascending: false, nullsFirst: false })
    .limit(300);
  return (data ?? []).map((v) => ({
    id: v.id as string,
    name: `${v.brand} ${v.model}`,
    year: v.manufacture_year as number,
    image: ((v.images as string[] | null) ?? [])[0] ?? null,
    soldOn: v.sold_at ? todayInColombo(new Date(v.sold_at as string)) : null,
  }));
}
