import "server-only";
import { siteConfig } from "@/config/site";

/**
 * Emails are sent with Resend (https://resend.com, free plan: 3,000 emails a
 * month). Without RESEND_API_KEY and EMAIL_FROM nothing is sent: the email is
 * written to the server log instead, so every form still works.
 */
export const isEmailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

type Email = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  headers?: Record<string, string>;
};

export async function sendEmail(email: Email): Promise<boolean> {
  const to = Array.isArray(email.to) ? email.to : [email.to];
  if (to.length === 0) return false;
  if (!isEmailConfigured) {
    console.info(`[email not sent: RESEND_API_KEY / EMAIL_FROM not set] to ${to.join(", ")}: ${email.subject}\n${email.text}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to,
        subject: email.subject,
        html: email.html,
        text: email.text,
        reply_to: email.replyTo,
        headers: email.headers,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Resend error ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Could not send email", err);
    return false;
  }
}

/** Addresses that receive "new request" notifications (comma separated). */
export function adminEmails(): string[] {
  return (process.env.ADMIN_NOTIFY_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * A simple branded email. Paragraphs are plain text (escaped here); `rows`
 * renders a two-column details table; `button` a call to action.
 */
export function renderEmail(opts: {
  lang?: string;
  heading: string;
  paragraphs: string[];
  rows?: [string, string][];
  button?: { label: string; url: string };
  footer?: string[];
}): { html: string; text: string } {
  const rows = opts.rows?.filter(([, v]) => v) ?? [];
  const html = `<!doctype html>
<html lang="${opts.lang ?? "en"}"><body style="margin:0;background:#f4f1ea;font-family:Arial,'Noto Sans Sinhala','Noto Sans Tamil',sans-serif;color:#1c1a17">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#0d0c0b;padding:20px 28px;color:#d9c39a;font-size:18px;letter-spacing:2px;text-transform:uppercase">${esc(siteConfig.name)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3">${esc(opts.heading)}</h1>
${opts.paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;white-space:pre-line">${esc(p)}</p>`).join("\n")}
${
  rows.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:8px 0 18px;border-collapse:collapse;font-size:14px">${rows
        .map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #eee;color:#6b665d;vertical-align:top;width:38%">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;white-space:pre-line">${esc(v)}</td></tr>`)
        .join("")}</table>`
    : ""
}
${opts.button ? `<p style="margin:22px 0"><a href="${esc(opts.button.url)}" style="display:inline-block;background:#b59a6e;color:#0d0c0b;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">${esc(opts.button.label)}</a></p>` : ""}
</td></tr>
${opts.footer?.length ? `<tr><td style="padding:16px 28px 24px;border-top:1px solid #eee;font-size:12px;line-height:1.6;color:#6b665d">${opts.footer.map((f) => esc(f).replace(/(https?:\/\/\S+)/g, '<a href="$1" style="color:#6b665d">$1</a>')).join("<br>")}</td></tr>` : ""}
</table></td></tr></table></body></html>`;

  const text = [
    opts.heading,
    "",
    ...opts.paragraphs.flatMap((p) => [p, ""]),
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(rows.length ? [""] : []),
    ...(opts.button ? [`${opts.button.label}: ${opts.button.url}`, ""] : []),
    ...(opts.footer ?? []),
  ].join("\n");
  return { html, text };
}
