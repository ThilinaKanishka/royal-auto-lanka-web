import { after } from "next/server";
import { getAllVehicles } from "@/lib/data/vehicles";
import { isAdminRequest, isBot, recordView } from "@/lib/leads";

/** One vehicle page view; counted once per visitor per vehicle per day. Body: { slug } */
export async function POST(request: Request) {
  const ua = request.headers.get("user-agent");
  if (isBot(ua) || isAdminRequest(request.headers.get("cookie"))) return new Response(null, { status: 204 });

  let slug = "";
  try {
    const body = (await request.json()) as { slug?: unknown };
    slug = typeof body.slug === "string" ? body.slug : "";
  } catch {
    return new Response(null, { status: 400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";

  after(async () => {
    const vehicle = (await getAllVehicles()).find((v) => v.slug === slug);
    if (vehicle) await recordView(vehicle.id, ip, ua ?? "");
  });
  return new Response(null, { status: 204 });
}
