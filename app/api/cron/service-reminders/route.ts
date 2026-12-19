import { createServiceClient } from "@/lib/supabase/service";
import { sendReminderEmail } from "@/lib/data/service-books";
import { todayInColombo } from "@/lib/format";
import { BOOK_COLUMNS, REMINDER_LEAD_DAYS, dueReminders, rowToBook, type BookRow } from "@/lib/service-books";

/**
 * Daily job (vercel.json "crons"): emails buyers 14 days before their revenue
 * licence, insurance or service date. Each reminder is emailed once; the
 * admin's "Reminders due" list covers buyers without an email (WhatsApp).
 *
 * Vercel sends "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const today = todayInColombo();
  const until = new Date(Date.parse(`${today}T00:00:00Z`) + REMINDER_LEAD_DAYS * 86_400_000).toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("service_books")
    .select(BOOK_COLUMNS)
    .eq("reminders_enabled", true)
    .not("buyer_email", "is", null)
    .or(
      ["licence_expiry", "insurance_expiry", "next_service_date"].map((c) => `and(${c}.gte.${today},${c}.lte.${until})`).join(","),
    )
    .limit(1000);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const books = ((data ?? []) as BookRow[]).map(rowToBook);
  if (books.length === 0) return Response.json({ checked: 0, sent: 0 });

  const { data: sentRows } = await supabase
    .from("service_reminders_sent")
    .select("book_id, kind, due_date, emailed_at")
    .in("book_id", books.map((b) => b.id))
    .not("emailed_at", "is", null);
  const done = new Set((sentRows ?? []).map((r) => `${r.book_id}|${r.kind}|${r.due_date}`));

  let sent = 0;
  let failed = 0;
  for (const book of books) {
    for (const r of dueReminders(book, today)) {
      if (done.has(`${book.id}|${r.kind}|${r.date}`)) continue;
      const ok = await sendReminderEmail(book, r.kind, r.date);
      if (!ok) {
        failed++;
        continue;
      }
      sent++;
      await supabase
        .from("service_reminders_sent")
        .upsert({ book_id: book.id, kind: r.kind, due_date: r.date, emailed_at: new Date().toISOString() }, { onConflict: "book_id,kind,due_date" });
    }
  }
  return Response.json({ checked: books.length, sent, failed });
}
