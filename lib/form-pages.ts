import "server-only";
import { siteConfig } from "@/config/site";
import { getSpecCatalog } from "@/lib/data/specs";

const COMMON_BRANDS = ["Toyota", "Honda", "Nissan", "Suzuki", "Mitsubishi", "Mazda", "Subaru", "Daihatsu", "Lexus", "Isuzu", "BMW", "Mercedes-Benz", "Audi", "Kia", "Hyundai"];

/** Brand and model suggestions for the Find / Sell forms. */
export async function getBrandSuggestions() {
  let models: { brand: string; name: string }[] = [];
  try {
    models = (await getSpecCatalog()).flatMap((b) => b.models.map((m) => ({ brand: b.name, name: m.name })));
  } catch {}
  const brands = [...new Set([...models.map((m) => m.brand), ...COMMON_BRANDS, ...siteConfig.brands])].sort((a, b) => a.localeCompare(b));
  const byBrand: Record<string, string[]> = {};
  for (const m of models) (byBrand[m.brand] ??= []).push(m.name);
  return { brands, models: byBrand };
}
