/**
 * Research helper: adds the model codes, tyre and wheel sizes, seat material
 * and body colours from the cached Carsensor pages to the existing spec files,
 * without changing anything else in them. The grades are built in memory
 * exactly as build-carsensor.mjs builds them, then matched to the grades in
 * the file by name (and the variants by 2WD / 4WD).
 *
 *   node scripts/research/enrich-carsensor.mjs <cacheDir> [<file> …]   (no file = every model)
 *
 * Models made from data/vehicle-specs/_all-trims/ (Aqua, Vitz, Yaris, Passo)
 * are matched the same way, with a source list given in EXTRA below.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { makeModel, setCacheDir } from "./build-carsensor.mjs";
import { MODELS } from "./toyota-models.mjs";

const [cacheDir, ...wanted] = process.argv.slice(2);
if (!cacheDir) {
  console.error("Usage: node enrich-carsensor.mjs <cacheDir> [<file> …]");
  process.exit(1);
}
setCacheDir(cacheDir);
const OUT = path.join(process.cwd(), "data", "vehicle-specs");

/** Models built from _all-trims: their Carsensor pages, for this script only. */
export const EXTRA = [
  { file: "toyota-aqua", model: "Aqua", gens: [{ code: "P10", src: ["aqua/F001"] }, { code: "K10", src: ["aqua/F002"] }] },
  { file: "toyota-vitz", model: "Vitz", gens: [{ code: "XP10", src: ["vitz/F001"] }, { code: "XP90", src: ["vitz/F002"] }, { code: "XP130", src: ["vitz/F003"] }] },
  { file: "toyota-yaris", model: "Yaris", gens: [{ code: "XP210", src: ["yaris/F001"] }] },
  { file: "toyota-passo", model: "Passo", gens: [{ code: "C10", src: ["passo/F001"] }, { code: "C30", src: ["passo/F002"] }, { code: "M700", src: ["passo/F003"] }] },
];

const VARIANT_KEYS = ["modelCodes", "tyreFront", "tyreRear", "wheelSize", "wheelSizeRear"];
const norm = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Same words in any order: "Athlete 2.0-T" = "2.0 Athlete -T". */
const words = (s) => norm(s).replace(/-/g, " -").split(" ").filter(Boolean).sort().join(" ");
const noCc = (s) => norm(s).replace(/^\d\.\d\s+/, "");

/** The built grade for a grade in the file: exact name, then same words, then the name without the engine size; only a single match counts. */
function findGrade(built, name) {
  for (const key of [norm, words, noCc]) {
    const hits = built.filter((g) => key(g.name) === key(name));
    if (hits.length === 1) return hits[0];
    if (hits.length > 1) return null;
  }
  return null;
}

let totalGrades = 0;
let matchedGrades = 0;
const list = wanted.length ? wanted : [...MODELS.map((m) => m.file), ...EXTRA.map((m) => m.file)];
for (const name of list) {
  const cfg = MODELS.find((m) => m.file === name) ?? EXTRA.find((m) => m.file === name);
  if (!cfg) {
    console.error(`No model "${name}"`);
    continue;
  }
  const file = path.join(OUT, `${name}.json`);
  const raw = await readFile(file, "utf8");
  const current = JSON.parse(raw);
  let built;
  try {
    built = await makeModel(cfg);
  } catch (e) {
    console.error(`${name}: ${e.message}`);
    continue;
  }
  const missing = [];
  for (const gen of current.generations) {
    const src = built.generations.find((g) => g.code === gen.code);
    for (const grade of gen.grades ?? []) {
      totalGrades++;
      const s = src && findGrade(src.grades, grade.name);
      if (!s) {
        missing.push(`${gen.code} ${grade.name}`);
        continue;
      }
      matchedGrades++;
      if (s.interior) grade.interior = { ...s.interior, ...grade.interior };
      if (s.colours) grade.colours = s.colours;
      for (const v of grade.variants) {
        const sv = s.variants.find((x) => x.driveType === v.driveType) ?? (s.variants.length === 1 && grade.variants.length === 1 ? s.variants[0] : null);
        if (!sv) continue;
        for (const k of VARIANT_KEYS) if (sv[k] !== undefined) v[k] = sv[k];
      }
    }
  }
  const text = JSON.stringify(current, null, 2) + "\n";
  if (text !== raw.replace(/\r\n/g, "\n")) await writeFile(file, text);
  console.log(`${name}: ${current.generations.reduce((n, g) => n + (g.grades?.length ?? 0), 0) - missing.length} grades enriched${missing.length ? `, not matched: ${missing.slice(0, 6).join("; ")}${missing.length > 6 ? ` (+${missing.length - 6})` : ""}` : ""}`);
}
console.log(`Total: ${matchedGrades} of ${totalGrades} grades matched`);
