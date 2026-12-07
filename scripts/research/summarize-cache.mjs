/**
 * Research helper: one line per cached Carsensor generation: years, trim
 * pages, chassis codes and a few grade names. Used to give each generation
 * its code in the model list.
 *
 *   node scripts/research/summarize-cache.mjs <cacheDir> <maker> <slug> […]
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseTrimPage } from "./carsensor-parse.mjs";

const [cacheDir, maker, ...slugs] = process.argv.slice(2);
for (const slug of slugs) {
  const dir = path.join(cacheDir, maker, slug);
  const gens = (await readdir(dir).catch(() => [])).filter((f) => /^F\d+$/.test(f)).sort();
  for (const f of gens) {
    const files = (await readdir(path.join(dir, f))).filter((x) => /^M\d+G\d+\.html$/.test(x));
    if (!files.length) continue;
    const rows = await Promise.all(files.map(async (x) => parseTrimPage(await readFile(path.join(dir, f, x), "utf8"))));
    const from = Math.min(...rows.map((r) => r.period.from ?? 999999));
    const to = Math.max(...rows.map((r) => r.period.to ?? 999999));
    const chassis = [...new Set(rows.map((r) => r.chassis).filter(Boolean))].sort();
    const names = [...new Set(rows.map((r) => r.name))];
    console.log(`${slug}/${f}  ${Math.floor(from / 100)}–${to === 999999 ? "now" : Math.floor(to / 100)}  ${rows.length} pages, ${names.length} names  [${chassis.join(" ")}]  e.g. ${names.slice(0, 4).join(" | ")}`);
  }
}
