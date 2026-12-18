import "server-only";
import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { formatDate } from "@/lib/format";
import { createServiceClient } from "@/lib/supabase/service";
import { sendEmail, renderEmail } from "@/lib/email";
import {
  BOOK_COLUMNS,
  RECORD_COLUMNS,
  isBookToken,
  rowToBook,
  rowToRecord,
  serviceBookPath,
  type BookRow,
  type RecordRow,
  type ReminderKind,
  type ServiceBook,
  type ServiceRecord,
} from "@/lib/service-books";

/**
 * The buyer's private page is found by its secret token. The tables are
 * admin-only, so this reads with the service role key on the server and is
 * never cached (a new link or "reminders off" shows straight away).
 */
export async function getBookByToken(token: string): Promise<{ book: ServiceBook; records: ServiceRecord[] } | null> {
  if (!isBookToken(token)) return null;
  const supabase = createServiceClient();
  const { data } = await supabase.from("service_books").select(BOOK_COLUMNS).eq("token", token).maybeSingle();
  if (!data) return null;
  const book = rowToBook(data as BookRow);
  const { data: rows } = await supabase
    .from("service_records")
    .select(RECORD_COLUMNS)
    .eq("book_id", book.id)
    .order("service_date", { ascending: false })
    .limit(500);
  return { book, records: ((rows ?? []) as RecordRow[]).map(rowToRecord) };
}

/** Turns off reminders from the buyer's own page or the email's unsubscribe button */
export async function stopRemindersByToken(token: string) {
  if (!isBookToken(token)) return false;
  const supabase = createServiceClient();
  const { error } = await supabase.from("service_books").update({ reminders_enabled: false }).eq("token", token);
  return !error;
}

export function serviceBookUrl(b: Pick<ServiceBook, "token" | "language">) {
  return `${siteConfig.url}${serviceBookPath(b.token, b.language)}`;
}

function oneClickStopUrl(token: string) {
  return `${siteConfig.url}/api/service-book/stop?token=${encodeURIComponent(token)}`;
}

/** Pre-filled WhatsApp text, in the buyer's language */
export async function reminderWhatsappText(b: ServiceBook, kind: ReminderKind, date: string) {
  const t = await getTranslations({ locale: b.language, namespace: "email.serviceBook" });
  return t(`whatsapp.${kind}`, {
    name: b.buyerName,
    site: siteConfig.name,
    vehicle: b.vehicleName,
    date: formatDate(date, b.language),
    url: serviceBookUrl(b),
  });
}

export async function welcomeWhatsappText(b: ServiceBook) {
  const t = await getTranslations({ locale: b.language, namespace: "email.serviceBook" });
  return t("whatsapp.welcome", { name: b.buyerName, site: siteConfig.name, vehicle: b.vehicleName, url: serviceBookUrl(b) });
}

/** Reminder email; false when it could not be sent */
export async function sendReminderEmail(b: ServiceBook, kind: ReminderKind, date: string) {
  if (!b.buyerEmail) return false;
  const t = await getTranslations({ locale: b.language, namespace: "email.serviceBook" });
  const when = formatDate(date, b.language);
  const paragraphs = [t("hello", { name: b.buyerName }), t(`reminder.${kind}`, { vehicle: b.vehicleName, date: when })];
  if (kind === "service" && b.nextServiceKm) paragraphs.push(t("reminder.serviceKm", { km: b.nextServiceKm.toLocaleString("en-LK") }));
  paragraphs.push(t("reminder.help", { phone: siteConfig.phoneDisplay }));
  const { html, text } = renderEmail({
    lang: b.language,
    heading: t(`subject.${kind}`, { vehicle: b.vehicleName, date: when }),
    paragraphs,
    button: { label: t("button"), url: serviceBookUrl(b) },
    footer: [t("footer", { site: siteConfig.name }), t("stop", { url: `${serviceBookUrl(b)}#reminders` })],
  });
  return sendEmail({
    to: b.buyerEmail,
    subject: t(`subject.${kind}`, { vehicle: b.vehicleName, date: when }),
    html,
    text,
    headers: { "List-Unsubscribe": `<${oneClickStopUrl(b.token)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
}

/** The "here is your service book" email sent from the admin */
export async function sendWelcomeEmail(b: ServiceBook) {
  if (!b.buyerEmail) return false;
  const t = await getTranslations({ locale: b.language, namespace: "email.serviceBook" });
  const { html, text } = renderEmail({
    lang: b.language,
    heading: t("welcome.heading", { vehicle: b.vehicleName }),
    paragraphs: [t("hello", { name: b.buyerName }), t("welcome.body", { site: siteConfig.name }), t("welcome.keep")],
    button: { label: t("button"), url: serviceBookUrl(b) },
    footer: [t("footer", { site: siteConfig.name })],
  });
  return sendEmail({ to: b.buyerEmail, subject: t("welcome.heading", { vehicle: b.vehicleName }), html, text });
}
