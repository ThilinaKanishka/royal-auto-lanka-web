import "server-only";
import { createHash } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { todayInColombo } from "@/lib/format";

/** Search engines, link previews and monitoring tools are not visitors. */
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|monitor|lighthouse|headless|curl|wget|python|axios|node-fetch|go-http/i;

export function isBot(userAgent: string | null) {
  return !userAgent || BOT.test(userAgent);
}

/**
 * True when the request comes from someone logged in to the admin panel. There
 * is no public sign-up, so any Supabase login cookie means an admin.
 */
export function isAdminRequest(cookieHeader: string | null) {
  return /(^|;\s*)sb-[^=]*-auth-token/.test(cookieHeader ?? "");
}

/**
 * A one-way visitor id that changes every day: the same person counts once
 * per vehicle per day, and can't be followed across days. The IP address
 * itself is never stored.
 */
function visitorHash(ip: string, userAgent: string, day: string) {
  const salt = process.env.ANALYTICS_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "royal-auto-lanka";
  return createHash("sha256").update(`${salt}|${day}|${ip}|${userAgent}`).digest("hex").slice(0, 32);
}

export type LeadKind = "whatsapp" | "call" | "form";

export async function recordLead(lead: { kind: LeadKind; source: string; vehicleId: string | null; page: string }) {
  const { error } = await createServiceClient()
    .from("leads")
    .insert({ kind: lead.kind, source: lead.source.slice(0, 60), vehicle_id: lead.vehicleId, page: lead.page.slice(0, 200) });
  if (error) console.error("Could not record lead", error.message);
}

export async function recordView(vehicleId: string, ip: string, userAgent: string) {
  const day = todayInColombo();
  const { error } = await createServiceClient()
    .from("vehicle_views")
    .upsert({ vehicle_id: vehicleId, day, visitor: visitorHash(ip, userAgent, day) }, { onConflict: "vehicle_id,day,visitor", ignoreDuplicates: true });
  if (error) console.error("Could not record view", error.message);
}
