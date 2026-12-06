import "server-only";
import { headers } from "next/headers";

/** Names of the hidden anti-spam fields every public form sends. */
export const HONEYPOT_FIELD = "website";
export const STARTED_FIELD = "_started";

/**
 * Spam protection for public forms:
 *  1. a hidden "website" field that people never see (bots fill it in)
 *  2. the form must have been open for at least 2 seconds
 *  3. Cloudflare Turnstile, when TURNSTILE_SECRET_KEY is set
 * Returns "ok", "bot" (silently pretend success) or "captcha" (ask again).
 */
export async function checkHuman(fd: FormData): Promise<"ok" | "bot" | "captcha"> {
  if (String(fd.get(HONEYPOT_FIELD) ?? "").trim()) return "bot";
  const started = Number(fd.get(STARTED_FIELD));
  if (Number.isFinite(started) && started > 0 && Date.now() - started < 2000) return "bot";

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return "ok";
  const token = String(fd.get("cf-turnstile-response") ?? "");
  if (!token) return "captcha";
  try {
    const h = await headers();
    const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success ? "ok" : "captcha";
  } catch (err) {
    // Cloudflare unreachable: let the person through rather than lose the request
    console.error("Turnstile check failed", err);
    return "ok";
  }
}
