import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { toLocalized } from "@/lib/i18n-content";
import type { ShippingRow, ShippingStatus } from "@/lib/tools";

/** Cache tags. Admin saves call updateTag() with these. */
export const SHIPPING_TAG = "shipping";
export const SETTINGS_TAG = "settings";

/** Vessels from 45 days ago onwards, soonest first. */
export const getShippingSchedule = unstable_cache(
  async (): Promise<{ rows: ShippingRow[]; updatedAt: string | null }> => {
    const db = createPublicClient();
    const since = new Date(Date.now() - 45 * 86_400_000).toISOString().slice(0, 10);
    const [{ data, error }, { data: setting }] = await Promise.all([
      db.from("shipping_schedules").select("id, vessel_name, departure_port, departure_date, eta_colombo, status, notes").gte("departure_date", since).order("departure_date").order("vessel_name"),
      db.from("settings").select("updated_at").eq("key", "shipping_schedule").maybeSingle(),
    ]);
    if (error || !data) throw new Error(`Could not load the shipping schedule: ${error?.message}`);
    return {
      rows: data.map((r) => ({
        id: r.id,
        vessel: r.vessel_name,
        port: r.departure_port,
        departure: r.departure_date,
        eta: r.eta_colombo,
        status: r.status as ShippingStatus,
        notes: toLocalized(r.notes),
      })),
      updatedAt: setting?.updated_at ?? null,
    };
  },
  ["tools:shipping"],
  { tags: [SHIPPING_TAG], revalidate: 3600 },
);

/** A public setting (JSON) by key, with its last change time. */
export const getSetting = unstable_cache(
  async (key: string): Promise<{ value: Record<string, unknown>; updatedAt: string } | null> => {
    const { data, error } = await createPublicClient().from("settings").select("value, updated_at").eq("key", key).maybeSingle();
    if (error) throw new Error(`Could not load settings: ${error.message}`);
    return data ? { value: (data.value ?? {}) as Record<string, unknown>, updatedAt: data.updated_at } : null;
  },
  ["settings"],
  { tags: [SETTINGS_TAG], revalidate: 3600 },
);
