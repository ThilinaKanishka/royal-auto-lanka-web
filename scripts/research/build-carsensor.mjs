/**
 * Research helper: builds data/vehicle-specs/<file>.json for models in
 * scripts/research/toyota-models.mjs and nissan-models.mjs from cached Carsensor pages, with the
 * grades rule (every trim the maker sold is a grade; only 2WD / 4WD versions
 * are variants). Photos, price, pros and cons already in a file are kept.
 *
 *   node scripts/research/build-carsensor.mjs <cacheDir> <file> [<file> …]
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseTrimPage } from "./carsensor-parse.mjs";
import { buildGrades, featureList, translator } from "./grades.mjs";
import { NAMES_JA, SKIP_TRIM } from "./names-ja.mjs";
import { MODELS } from "./models.mjs";

const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
let [cacheDir, ...wanted] = isMain ? process.argv.slice(2) : [];
/** For enrich-carsensor.mjs, which imports this file. */
export const setCacheDir = (dir) => (cacheDir = dir);
const OUT = path.join(process.cwd(), "data", "vehicle-specs");
const translate = translator(NAMES_JA);
let problems = 0;

async function readSource(maker, src) {
  const [slug, f] = src.s.split("/");
  const dir = path.join(cacheDir, maker, slug, f);
  const files = (await readdir(dir).catch(() => [])).filter((x) => /^M\d+G\d+\.html$/.test(x)).sort();
  if (!files.length) throw new Error(`nothing cached for ${src.s}`);
  const rows = [];
  const prices = {};
  for (const file of files) {
    const r = parseTrimPage(await readFile(path.join(dir, file), "utf8"));
    Object.assign(prices, r.prices);
    // `chassis`: only the trims of these chassis codes (a Carsensor page can mix two generations)
    if (!SKIP_TRIM.test(r.name) && (!src.chassis || src.chassis.test(r.chassis ?? ""))) rows.push({ ...r, page: file.replace(".html", ""), src });
  }
  for (const r of rows) r.price = prices[r.page] ?? null;
  return rows;
}

/** Puts "Van", "Hybrid"… after the engine size: "2.0 Van DX". Skipped when the name already says it. */
function withPrefix(name, prefix) {
  if (!prefix) return name;
  const en = translate(name);
  if (en.toLowerCase().includes(prefix.toLowerCase())) return name;
  const m = name.match(/^(\d\.\d)(?:\s+(.*))?$/);
  return m ? `${m[1]} ${prefix} ${m[2] ?? ""}`.trim() : `${prefix} ${name}`;
}

const mostCommon = (list) => [...list.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

/** The spec file for a model, built in memory (`current` = the file as it is now). */
export async function makeModel(cfg) {
  const file = path.join(OUT, `${cfg.file}.json`);
  const current = JSON.parse(await readFile(file, "utf8").catch(() => "null")) ?? { generations: [] };
  const generations = [];
  for (const g of cfg.gens) {
    const rows = (await Promise.all(g.src.map((s) => readSource(cfg.maker ?? "toyota", typeof s === "string" ? { s } : s)))).flat();
    // Latest facelift first, so its specs are kept for a trim sold in several periods
    rows.sort((a, b) => (b.period.from ?? 0) - (a.period.from ?? 0));
    // One fuel economy test for the generation where possible
    const modes = ["WLTC", "JC08", "10-15"];
    const count = Object.fromEntries(modes.map((m) => [m, rows.filter((r) => r.economy[m]).length]));
    const main = modes.slice().sort((a, b) => count[b] - count[a])[0];
    const trims = rows.map((r) => {
      const mode = r.economy[main] ? main : modes.find((m) => r.economy[m]);
      return {
        // `dropName`: words every trim of the model has ("(e-POWER)" on the Kicks P15)
        name: withPrefix(cfg.dropName ? r.name.replace(cfg.dropName, " ").replace(/\s+/g, " ").trim() : r.name, r.src.prefix),
        engineCode: r.engineCode,
        engineCc: r.engineCc,
        fuelType: r.fuelType,
        transmission: r.transmission,
        transRaw: r.transRaw,
        driveType: r.driveType,
        powerKw: r.powerKw,
        torqueNm: r.torqueNm,
        fuelEconomy: mode ? { kmpl: r.economy[mode], mode } : null,
        weightKg: r.weightKg,
        seats: r.seats,
        doors: r.doors,
        price: r.price,
        modelCode: r.modelCode,
        tyreFront: r.tyreFront,
        tyreRear: r.tyreRear,
        colours: r.colours,
        leather: r.leather,
        features: r.features,
      };
    });
    const { grades, featureKeys, problems: p } = buildGrades(trims, { translate, mergeBody: Boolean(g.mergeBody ?? cfg.mergeBody) });
    for (const x of p) {
      problems++;
      console.error(`  ! ${cfg.file} ${g.code}: ${x}`);
    }
    const years = rows.flatMap((r) => [r.period.from, r.period.to]).filter(Boolean);
    const stillMade = rows.some((r) => r.period.from && !r.period.to && r.period.from >= 202301);
    const chassis = [...new Set(rows.map((r) => r.chassis).filter((c) => c && /^[A-Z0-9-]{1,20}$/.test(c)))].sort();
    const cur = current.generations.find((c) => c.code === g.code) ?? {};
    const keep = Object.fromEntries(["priceRange", "pros", "cons", "images"].map((k) => [k, cur[k]]).filter(([, v]) => v !== undefined));
    generations.push({
      code: g.code,
      ...(g.slug ? { slug: g.slug } : {}),
      chassisCodes: (g.chassisCodes ?? chassis).slice(0, 30),
      localName: g.localName ?? mostCommon(rows.filter((r) => r.driveType !== "4wd").map((r) => r.chassis).filter(Boolean)),
      productionStart: g.start ?? Math.floor(Math.min(...years) / 100),
      productionEnd: g.end !== undefined ? g.end : stillMade ? null : Math.floor(Math.max(...years) / 100),
      bodyType: g.bodyType,
      ...keep,
      features: featureList(featureKeys),
      grades,
    });
    console.log(`${cfg.file} ${g.code}: ${rows.length} trim pages → ${grades.length} grades (${grades.filter((x) => x.variants.length === 2).length} with 2WD + 4WD)`);
  }
  const out = {
    $schema: "./schema.json",
    brand: cfg.brand ?? "Toyota",
    model: cfg.model,
    ...(cfg.slug ? { slug: cfg.slug } : {}),
    ...(cfg.tagline ? { tagline: cfg.tagline } : current.tagline ? { tagline: current.tagline } : {}),
    generations: [...generations, ...(cfg.extraGenerations ?? [])].sort((a, b) => (a.productionStart ?? 0) - (b.productionStart ?? 0)),
  };
  return out;
}

export async function buildModel(cfg) {
  const file = path.join(OUT, `${cfg.file}.json`);
  await writeFile(file, JSON.stringify(await makeModel(cfg), null, 2) + "\n");
}

if (isMain) for (const name of wanted) {
  const cfg = MODELS.find((m) => m.file === name);
  if (!cfg) {
    console.error(`No model "${name}" in toyota-models.mjs, nissan-models.mjs or honda-models.mjs`);
    problems++;
    continue;
  }
  await buildModel(cfg);
}
if (problems) process.exitCode = 1;
