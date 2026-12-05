"use server";

import { createServiceClient } from "@/lib/supabase/service";
import { parseChassis } from "@/lib/tools";

const TOOLS = ["grade_comparison", "vehicle_comparison", "manufacture_year", "tax_calculator", "fuel_calculator"] as const;
type Tool = (typeof TOOLS)[number];

/** Records what visitors look up in the tools (no personal data). Never fails the caller. */
export async function logToolSearch(tool: Tool, term: string, matched?: boolean) {
  const clean = String(term ?? "").trim().slice(0, 80);
  if (!TOOLS.includes(tool) || !clean) return;
  try {
    await createServiceClient().from("tool_searches").insert({ tool, term: clean, matched: matched ?? null });
  } catch {
    // logging is best-effort
  }
}

export type ChassisResult =
  | { status: "invalid" }
  | { status: "error" }
  | { status: "nomatch"; code: string; serial: string; codeKnown: boolean }
  | { status: "match"; code: string; serial: string; year: number; month: number | null; model: string; grade: string | null };

/**
 * Manufacture Year Check: finds the production range that contains the
 * chassis serial number. Runs on the server (the ranges are not public).
 */
export async function lookupChassis(input: string): Promise<ChassisResult> {
  const parsed = parseChassis(String(input ?? "").slice(0, 40));
  if (!parsed) return { status: "invalid" };

  try {
    const db = createServiceClient();
    const { data, error } = await db
      .from("production_ranges")
      .select("year, month, model_name, grade, serial_from")
      .eq("chassis_code", parsed.code)
      .lte("serial_from", parsed.serial)
      .gte("serial_to", parsed.serial)
      .order("serial_from", { ascending: false })
      .limit(1);
    if (error) throw error;

    const hit = data[0];
    await logToolSearch("manufacture_year", parsed.code, Boolean(hit));
    if (hit) {
      return { status: "match", code: parsed.code, serial: parsed.serialText, year: hit.year, month: hit.month, model: hit.model_name, grade: hit.grade };
    }
    const { count } = await db.from("production_ranges").select("id", { count: "exact", head: true }).eq("chassis_code", parsed.code);
    return { status: "nomatch", code: parsed.code, serial: parsed.serialText, codeKnown: (count ?? 0) > 0 };
  } catch {
    return { status: "error" };
  }
}
