"use server";

import { getGenerationDetail } from "@/lib/data/specs";
import type { GenerationDetail } from "@/lib/specs";

/** Vehicle Comparisons loads a generation's grades when the visitor picks it. */
export async function loadGeneration(slug: string): Promise<GenerationDetail | null> {
  if (typeof slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  try {
    return await getGenerationDetail(slug);
  } catch {
    return null;
  }
}
