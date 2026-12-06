import "server-only";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { siteConfig } from "@/config/site";
import { adminEmails, renderEmail, sendEmail } from "@/lib/email";
import { formatDate, formatTime } from "@/lib/format";
import type { RequestType } from "@/lib/requests";

const TYPE_LABEL: Record<RequestType, string> = {
  find_vehicle: "Find me a vehicle",
  sell_vehicle: "Sell your vehicle",
  auction_translation: "Auction sheet translation",
  test_drive: "Test drive booking",
};

/** Email to the business when someone sends a form (in English, like the admin panel). */
export async function notifyAdminOfRequest(r: {
  id: string;
  type: RequestType;
  name: string;
  phone: string;
  email?: string | null;
  rows: [string, string][];
  photoCount?: number;
}) {
  const to = adminEmails();
  if (to.length === 0) {
    console.info(`[new ${r.type} request ${r.id}] ADMIN_NOTIFY_EMAIL is not set, so no notification email was sent.`);
    return;
  }
  const { html, text } = renderEmail({
    heading: `New request: ${TYPE_LABEL[r.type]}`,
    paragraphs: [`${r.name} sent a "${TYPE_LABEL[r.type]}" request on the website.`],
    rows: [
      ["Name", r.name],
      ["Phone / WhatsApp", r.phone],
      ["Email", r.email ?? ""],
      ...r.rows,
      ...(r.photoCount ? ([["Photos", `${r.photoCount} (open the request to see them)`]] as [string, string][]) : []),
    ],
    button: { label: "Open in the admin panel", url: `${siteConfig.url}/admin/inbox/${r.id}` },
  });
  await sendEmail({ to, subject: `${TYPE_LABEL[r.type]}: ${r.name}`, html, text, replyTo: r.email ?? undefined });
}

/** Test drive emails to the customer: "received" (pending), "confirmed" or "cancelled". */
export async function emailTestDriveStatus(b: {
  email: string;
  locale: AppLocale;
  name: string;
  vehicle: string;
  date: string;
  time: string;
  token: string;
  status: "pending" | "confirmed" | "cancelled";
}) {
  const t = await getTranslations({ locale: b.locale, namespace: "email.testDrive" });
  const statusUrl = `${siteConfig.url}/${b.locale}/test-drive/${b.token}`;
  const when = `${formatDate(b.date, b.locale)} · ${formatTime(b.time, b.locale)}`;
  const { html, text } = renderEmail({
    lang: b.locale,
    heading: t(`${b.status}.heading`),
    paragraphs: [t("greeting", { name: b.name }), t(`${b.status}.body`)],
    rows: [
      [t("vehicle"), b.vehicle],
      [t("when"), when],
      [t("address"), siteConfig.address[b.locale]],
    ],
    button: { label: t("viewStatus"), url: statusUrl },
    footer: [t("footer", { phone: siteConfig.phoneDisplay })],
  });
  await sendEmail({ to: b.email, subject: t(`${b.status}.subject`, { vehicle: b.vehicle }), html, text });
}
