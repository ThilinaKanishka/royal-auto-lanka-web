/**
 * Research helper: lists the Japanese words in cached Carsensor grade names
 * that names-ja.mjs can't translate yet, most used first, with an example.
 *
 *   node scripts/research/unknown-words.mjs <cacheDir> <maker> [slug …]
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { unknownRuns } from "./grades.mjs";
import { NAMES_JA, SKIP_TRIM } from "./names-ja.mjs";

const [cacheDir, maker, ...only] = process.argv.slice(2);
const root = path.join(cacheDir, maker);
const slugs = only.length ? only : await readdir(root);
const found = new Map();
for (const slug of slugs) {
  for (const f of (await readdir(path.join(root, slug)).catch(() => [])).filter((x) => /^F\d+$/.test(x))) {
    for (const file of (await readdir(path.join(root, slug, f))).filter((x) => /^M\d+G\d+\.html$/.test(x))) {
      const html = await readFile(path.join(root, slug, f, file), "utf8");
      const name = [...html.matchAll(/"name":"([^"]*)"\}\}/g)].map((m) => m[1]).at(-1) ?? "";
      if (SKIP_TRIM.test(name)) continue;
      for (const run of unknownRuns(name, NAMES_JA)) {
        const e = found.get(run) ?? { n: 0, ex: `${slug}: ${name}` };
        e.n++;
        found.set(run, e);
      }
    }
  }
}
for (const [run, e] of [...found].sort((a, b) => b[1].n - a[1].n)) console.log(`${run}\t${e.n}\t${e.ex}`);
console.error(`${found.size} unknown words`);
