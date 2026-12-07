/**
 * Research helper: rebuilds data/vehicle-specs/<file>.json from its full trim
 * list in data/vehicle-specs/_all-trims/ with the grades rule (every trim is a
 * grade; only 2WD / 4WD versions are variants). Model and generation details
 * (tagline, codes, years, price, pros, cons, photos) are kept from the
 * current file.
 *
 *   node scripts/research/rebuild-from-all-trims.mjs toyota-vitz toyota-passo …
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildGrades, featureList, translator } from "./grades.mjs";
import { NAMES_JA } from "./names-ja.mjs";

const DIR = path.join(process.cwd(), "data", "vehicle-specs");
const translate = translator(NAMES_JA);
let bad = 0;

for (const name of process.argv.slice(2)) {
  const all = JSON.parse(await readFile(path.join(DIR, "_all-trims", `${name}.json`), "utf8"));
  const current = JSON.parse(await readFile(path.join(DIR, `${name}.json`), "utf8"));
  const out = {
    $schema: "./schema.json",
    brand: current.brand,
    model: current.model,
    ...(current.slug ? { slug: current.slug } : {}),
    ...(current.tagline ? { tagline: current.tagline } : {}),
    generations: all.generations.map((g) => {
      const cur = current.generations.find((c) => c.code === g.code) ?? {};
      const { grades, featureKeys, problems } = buildGrades(g.grades, { translate });
      for (const p of problems) {
        bad++;
        console.error(`  ! ${name} ${g.code}: ${p}`);
      }
      const keep = Object.fromEntries(
        ["slug", "chassisCodes", "localName", "productionStart", "productionEnd", "bodyType", "priceRange", "pros", "cons", "images"].map((k) => [k, cur[k] ?? g[k]]).filter(([, v]) => v !== undefined),
      );
      console.log(`${name} ${g.code}: ${g.grades.length} trims → ${grades.length} grades (${grades.filter((x) => x.variants.length === 2).length} with 2WD + 4WD)`);
      return { code: g.code, ...keep, features: featureList(featureKeys), grades };
    }),
  };
  await writeFile(path.join(DIR, `${name}.json`), JSON.stringify(out, null, 2) + "\n");
}
if (bad) process.exitCode = 1;
