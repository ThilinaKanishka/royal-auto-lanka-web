/**
 * Research helper: checks that the given spec files are in the database
 * (model, every generation, the same number of grades) and prints their status.
 *
 *   npx tsx --env-file=.env.local scripts/research/check-db.mts toyota-corolla …
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
let bad = 0;
for (const name of process.argv.slice(2)) {
  const file = JSON.parse(await readFile(path.join("data", "vehicle-specs", `${name}.json`), "utf8"));
  const { data: models } = await db.from("car_models").select("id, name, car_brands!inner(name)").eq("name", file.model).eq("car_brands.name", file.brand);
  const model = models?.[0];
  if (!model) {
    console.log(`✗ ${name}: model "${file.model}" not in the database`);
    bad++;
    continue;
  }
  const { data: gens } = await db.from("car_generations").select("id, code, data_status").eq("model_id", model.id);
  const parts: string[] = [];
  for (const g of file.generations) {
    const row = gens?.find((x) => x.code === g.code);
    if (!row) {
      parts.push(`${g.code} MISSING`);
      bad++;
      continue;
    }
    const { count } = await db.from("car_grades").select("id", { count: "exact", head: true }).eq("generation_id", row.id);
    const ok = count === g.grades.length;
    if (!ok) bad++;
    parts.push(`${g.code} ${count}/${g.grades.length}${ok ? "" : " ✗"} ${row.data_status}`);
  }
  console.log(`${bad ? "" : "✓"} ${name}: ${parts.join("; ")}`);
}
if (bad) process.exitCode = 1;
