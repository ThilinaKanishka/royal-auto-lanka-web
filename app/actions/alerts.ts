"use server";

import { after } from "next/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { createServiceClient } from "@/lib/supabase/service";
import { checkHuman } from "@/lib/forms/guard";
import { sendConfirmEmail, unsubscribeToken } from "@/lib/alerts";
import { getAllVehicles } from "@/lib/data/vehicles";
import { isValidEmail, type PublicFormState } from "@/lib/requests";
import { vehicleName } from "@/lib/vehicles";

/**
 * "Email me if the price drops". Always answers "check your email" so the
 * form can't be used to find out who is subscribed.
 */
export async function subscribePriceAlert(_prev: PublicFormState, fd: FormData): Promise<PublicFormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const vehicleId = String(fd.get("vehicleId") ?? "");
  const localeRaw = String(fd.get("locale") ?? "");
  const locale = hasLocale(routing.locales, localeRaw) ? localeRaw : routing.defaultLocale;
  if (!email) return { errors: { email: "required" } };
  if (!isValidEmail(email)) return { errors: { email: "email" } };

  const human = await checkHuman(fd);
  if (human === "bot") return { ok: true };
  if (human === "captcha") return { error: "captcha" };

  const vehicle = (await getAllVehicles()).find((v) => v.id === vehicleId);
  if (!vehicle || vehicle.sold) return { error: "unavailable" };

  const db = createServiceClient();
  const { data: existing } = await db
    .from("price_alerts")
    .select("token, confirmed_at, created_at")
    .eq("vehicle_id", vehicle.id)
    .eq("email", email)
    .maybeSingle();

  let token: string | null = null;
  if (!existing) {
    const { data, error } = await db.from("price_alerts").insert({ vehicle_id: vehicle.id, email, locale }).select("token").single();
    if (error) {
      console.error("Could not save price alert", error);
      return { error: "server" };
    }
    token = data.token;
  } else if (!existing.confirmed_at && Date.now() - new Date(existing.created_at).getTime() > 2 * 60 * 1000) {
    // Not confirmed yet: send the confirmation again (at most every 2 minutes)
    await db.from("price_alerts").update({ locale, created_at: new Date().toISOString() }).eq("token", existing.token);
    token = existing.token;
  }

  if (token) {
    const t = token;
    after(() =>
      sendConfirmEmail({ email, locale, token: t, vehicle: { slug: vehicle.slug, name: `${vehicle.manufactureYear} ${vehicleName(vehicle)}`, price: vehicle.price } }),
    );
  }
  return { ok: true };
}

/** Step 2 of the double opt-in (the button on the confirm page). */
export async function confirmPriceAlert(token: string): Promise<"ok" | "invalid"> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return "invalid";
  const db = createServiceClient();
  const { data } = await db.from("price_alerts").select("id, confirmed_at").eq("token", token).maybeSingle();
  if (!data) return "invalid";
  if (!data.confirmed_at) await db.from("price_alerts").update({ confirmed_at: new Date().toISOString() }).eq("id", data.id);
  return "ok";
}

export async function unsubscribePriceAlert(token: string): Promise<"ok" | "invalid"> {
  return (await unsubscribeToken(token)) ? "ok" : "invalid";
}
