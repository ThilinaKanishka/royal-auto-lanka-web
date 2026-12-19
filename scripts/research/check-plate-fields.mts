/**
 * Research helper: how many spec rows are published, and how many grades and
 * variants have the manufacturer plate fields (model codes, tyres, colours,
 * seat material) in the database.
 *
 *   npx tsx --env-file=.env.local scripts/research/check-plate-fields.mts
 */
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
type CountQuery = ReturnType<ReturnType<typeof db.from>["select"]>;
const count = async (table: string, f: (q: CountQuery) => PromiseLike<{ count: number | null }>) => (await f(db.from(table).select("id", { count: "exact", head: true }))).count ?? 0;

for (const t of ["car_models", "car_generations", "car_grades"]) {
  console.log(`${t}: ${await count(t, (q) => q.eq("data_status", "published"))} published, ${await count(t, (q) => q.eq("data_status", "needs_review"))} need review`);
}
console.log(`variants: ${await count("car_grade_variants", (q) => q)}`);
console.log(`  with model codes: ${await count("car_grade_variants", (q) => q.neq("model_codes", "{}"))}`);
console.log(`  with tyre size:   ${await count("car_grade_variants", (q) => q.not("tyre_front", "is", null))}`);
console.log(`grades with colours:       ${await count("car_grades", (q) => q.neq("colours", "[]"))}`);
console.log(`grades with seat material: ${await count("car_grades", (q) => q.not("seat_material", "is", null))}`);
const { data } = await db.from("car_grade_variants").select("model_codes, tyre_front, wheel_size_in, car_grades!inner(name, colours)").contains("model_codes", ["DBA-NZT260"]).limit(1);
console.log("sample DBA-NZT260:", JSON.stringify(data?.[0] ?? null).slice(0, 300));
