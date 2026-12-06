import "server-only";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { siteConfig } from "@/config/site";
import { createServiceClient } from "@/lib/supabase/service";
import { renderEmail, sendEmail } from "@/lib/email";
import { formatNumber } from "@/lib/vehicles";

export const unsubscribeUrl = (locale: AppLocale, token: string) => `${siteConfig.url}/${locale}/alerts/unsubscribe?token=${token}`;
export const confirmUrl = (locale: AppLocale, token: string) => `${siteConfig.url}/${locale}/alerts/confirm?token=${token}`;
/** One-click unsubscribe for email apps (RFC 8058) */
const oneClickUrl = (token: string) => `${siteConfig.url}/api/alerts/unsubscribe?token=${token}`;

function unsubscribeHeaders(token: string) {
  return { "List-Unsubscribe": `<${oneClickUrl(token)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}

type VehicleInfo = { slug: string; name: string; price: number };

/** Step 1 of the double opt-in: "please confirm your alert". */
export async function sendConfirmEmail(a: { email: string; locale: AppLocale; token: string; vehicle: VehicleInfo }) {
  const t = await getTranslations({ locale: a.locale, namespace: "email.alerts" });
  const { html, text } = renderEmail({
    lang: a.locale,
    heading: t("confirm.heading"),
    paragraphs: [t("confirm.body", { vehicle: a.vehicle.name })],
    button: { label: t("confirm.button"), url: confirmUrl(a.locale, a.token) },
    footer: [t("confirm.ignore"), t("unsubscribe", { url: unsubscribeUrl(a.locale, a.token) })],
  });
  await sendEmail({ to: a.email, subject: t("confirm.subject", { vehicle: a.vehicle.name }), html, text, headers: unsubscribeHeaders(a.token) });
}

/**
 * Called after the admin saves a vehicle. Emails every confirmed subscriber
 * when the price went down or the vehicle was marked as sold. Alerts for a
 * sold vehicle are removed afterwards.
 */
export async function notifyVehicleChange(
  vehicleId: string,
  before: { price: number; sold: boolean },
  after: { price: number; sold: boolean; slug: string; name: string },
) {
  const priceDrop = !after.sold && after.price < before.price;
  const soldNow = after.sold && !before.sold;
  if (!priceDrop && !soldNow) return;

  const db = createServiceClient();
  const { data: alerts, error } = await db
    .from("price_alerts")
    .select("email, locale, token")
    .eq("vehicle_id", vehicleId)
    .not("confirmed_at", "is", null);
  if (error || !alerts?.length) return;

  for (const a of alerts as { email: string; locale: AppLocale; token: string }[]) {
    const t = await getTranslations({ locale: a.locale, namespace: "email.alerts" });
    const vehicleUrl = `${siteConfig.url}/${a.locale}/inventory/${after.slug}`;
    const lkr = (n: number) => `LKR ${formatNumber(n)}`;
    const content = soldNow
      ? {
          subject: t("sold.subject", { vehicle: after.name }),
          heading: t("sold.heading"),
          paragraphs: [t("sold.body", { vehicle: after.name })],
          button: { label: t("sold.button"), url: `${siteConfig.url}/${a.locale}/inventory` },
        }
      : {
          subject: t("drop.subject", { vehicle: after.name }),
          heading: t("drop.heading"),
          paragraphs: [t("drop.body", { vehicle: after.name, old: lkr(before.price), new: lkr(after.price), saving: lkr(before.price - after.price) })],
          button: { label: t("drop.button"), url: vehicleUrl },
        };
    const { html, text } = renderEmail({
      lang: a.locale,
      heading: content.heading,
      paragraphs: content.paragraphs,
      button: content.button,
      footer: [t("why", { vehicle: after.name }), t("unsubscribe", { url: unsubscribeUrl(a.locale, a.token) })],
    });
    await sendEmail({ to: a.email, subject: content.subject, html, text, headers: unsubscribeHeaders(a.token) });
  }

  if (soldNow) await db.from("price_alerts").delete().eq("vehicle_id", vehicleId);
}

export async function unsubscribeToken(token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return false;
  const { error } = await createServiceClient().from("price_alerts").delete().eq("token", token);
  return !error;
}
