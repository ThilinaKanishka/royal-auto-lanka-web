import { after } from "next/server";
import { getAllVehicles } from "@/lib/data/vehicles";
import { isAdminRequest, isBot, recordLead } from "@/lib/leads";

/**
 * WhatsApp and call clicks, sent by the browser (navigator.sendBeacon).
 * Body: { kind: "whatsapp" | "call", source, page, slug? }. No personal data.
 */
export async function POST(request: Request) {
  const ua = request.headers.get("user-agent");
  if (isBot(ua) || isAdminRequest(request.headers.get("cookie"))) return new Response(null, { status: 204 });

  let body: { kind?: unknown; source?: unknown; page?: unknown; slug?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (body.kind !== "whatsapp" && body.kind !== "call") return new Response(null, { status: 400 });
  const kind = body.kind;
  const source = typeof body.source === "string" ? body.source.replace(/[^a-z0-9_-]/gi, "").slice(0, 60) : "";
  const page = typeof body.page === "string" && body.page.startsWith("/") ? body.page.slice(0, 200) : "";
  const slug = typeof body.slug === "string" ? body.slug : "";

  after(async () => {
    const vehicle = slug ? (await getAllVehicles()).find((v) => v.slug === slug) : undefined;
    await recordLead({ kind, source, vehicleId: vehicle?.id ?? null, page });
  });
  return new Response(null, { status: 204 });
}
