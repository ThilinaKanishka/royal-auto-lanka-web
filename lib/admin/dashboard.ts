import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { todayInColombo } from "@/lib/format";
import { daysInStock, listVehiclesForAdmin } from "@/lib/admin/vehicles";
import type { VehicleRow } from "@/lib/data/vehicles";

export type VehicleStats = { views: number; views7d: number; inquiries: number };

/** Views (all time and last 7 days) and inquiries per vehicle id. */
export async function getVehicleStats(): Promise<Map<string, VehicleStats>> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.rpc("vehicle_stats");
  if (error) throw new Error(error.message);
  const map = new Map<string, VehicleStats>();
  for (const r of (data ?? []) as { vehicle_id: string; views: number; views_7d: number; inquiries: number }[]) {
    map.set(r.vehicle_id, { views: Number(r.views), views7d: Number(r.views_7d), inquiries: Number(r.inquiries) });
  }
  return map;
}

/** Slow seller: in stock a long time and hardly anyone is looking at it. */
export const SLOW_DAYS = 45;
export const SLOW_VIEWS_7D = 5;
export function isSlowSeller(days: number, views7d: number) {
  return days >= SLOW_DAYS && views7d < SLOW_VIEWS_7D;
}

export type DayPoint = { day: string; views: number; inquiries: number };
export type Ranked = { key: string; label: string; value: number; href?: string; note?: string };

const MODEL_TOOLS = ["grade_comparison", "vehicle_comparison", "fuel_calculator"];

function title(v: Pick<VehicleRow, "manufacture_year" | "brand" | "model">) {
  return `${v.manufacture_year} ${v.brand} ${v.model}`;
}

export async function getDashboard() {
  const supabase = await createSessionClient();
  const today = todayInColombo();
  const monthStart = today.slice(0, 8) + "01";
  const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const [vehicles, stats, activity, newRequests, upcoming, searches, chassis] = await Promise.all([
    listVehiclesForAdmin(),
    getVehicleStats(),
    supabase.rpc("daily_activity", { days: 30 }),
    supabase.from("requests").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase
      .from("requests")
      .select("id", { count: "exact", head: true })
      .eq("type", "test_drive")
      .in("booking_status", ["pending", "confirmed"])
      .gte("booking_date", today),
    supabase.from("tool_searches").select("tool, term").in("tool", MODEL_TOOLS).gte("created_at", since30).limit(5000),
    supabase.rpc("top_searches", { for_tool: "manufacture_year", days: 30, max_rows: 6 }),
  ]);
  for (const r of [activity, newRequests, upcoming, searches, chassis]) if (r.error) throw new Error(r.error.message);

  const days: DayPoint[] = ((activity.data ?? []) as { day: string; views: number; inquiries: number }[]).map((d) => ({
    day: d.day,
    views: Number(d.views),
    inquiries: Number(d.inquiries),
  }));

  const available = vehicles.filter((v) => !v.sold && v.published);
  // sold_at is a timestamp: compare by its Sri Lanka date
  const soldThisMonth = vehicles.filter((v) => v.sold && v.sold_at && todayInColombo(new Date(v.sold_at)) >= monthStart).length;

  const withStats = vehicles.map((v) => ({ v, s: stats.get(v.id) ?? { views: 0, views7d: 0, inquiries: 0 } }));
  const ranked = (pick: (s: VehicleStats) => number, unit: string): Ranked[] =>
    withStats
      .filter(({ s }) => pick(s) > 0)
      .sort((a, b) => pick(b.s) - pick(a.s))
      .slice(0, 5)
      .map(({ v, s }) => ({
        key: v.id,
        label: title(v),
        value: pick(s),
        href: `/admin/vehicles/${v.id}`,
        note: `${pick(s)} ${unit}${v.sold ? " · sold" : ""}`,
      }));

  // Model names: comparisons are logged as "A vs B", count each side
  const modelCounts = new Map<string, { label: string; n: number }>();
  for (const row of (searches.data ?? []) as { tool: string; term: string }[]) {
    for (const name of row.term.split(/\s+vs\s+/i)) {
      const label = name.trim();
      if (!label) continue;
      const key = label.toLowerCase();
      const cur = modelCounts.get(key) ?? { label, n: 0 };
      cur.n += 1;
      modelCounts.set(key, cur);
    }
  }
  const models: Ranked[] = [...modelCounts.entries()]
    .sort((a, b) => b[1].n - a[1].n || a[1].label.localeCompare(b[1].label))
    .slice(0, 6)
    .map(([key, { label, n }]) => ({ key, label, value: n, note: `${n} ${n === 1 ? "search" : "searches"}` }));

  const chassisCodes: Ranked[] = ((chassis.data ?? []) as { term: string; searches: number; matched: number }[]).map((r) => ({
    key: r.term,
    label: r.term,
    value: Number(r.searches),
    note: `${r.searches} ${Number(r.searches) === 1 ? "search" : "searches"} · ${r.matched} found`,
  }));

  const slow = available
    .map((v) => ({ v, days: daysInStock(v), s: stats.get(v.id) ?? { views: 0, views7d: 0, inquiries: 0 } }))
    .filter(({ days, s }) => isSlowSeller(days, s.views7d))
    .sort((a, b) => b.days - a.days)
    .slice(0, 6)
    .map(({ v, days, s }) => ({ id: v.id, title: title(v), image: v.images[0] ?? null, price: Number(v.price), days, views7d: s.views7d, inquiries: s.inquiries }));

  return {
    cards: {
      available: available.length,
      soldThisMonth,
      newRequests: newRequests.count ?? 0,
      upcomingTestDrives: upcoming.count ?? 0,
      viewsThisWeek: days.slice(-7).reduce((n, d) => n + d.views, 0),
    },
    days,
    topViewed: ranked((s) => s.views, "views"),
    topInquired: ranked((s) => s.inquiries, "inquiries"),
    models,
    chassisCodes,
    slow,
  };
}
