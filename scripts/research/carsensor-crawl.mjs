/**
 * Research helper (not part of the website): downloads Carsensor catalogue
 * pages (Japanese-market manufacturer data) for vehicle specs research and
 * keeps them in a cache folder, so each page is fetched only once.
 *
 *   node scripts/research/carsensor-crawl.mjs <cacheDir> <maker> <slug> [<slug> …]
 *   e.g. node scripts/research/carsensor-crawl.mjs ../cache toyota corolla allion
 *
 * For every model slug it saves the model page, each generation page (F001…)
 * that was made in or after 1980, and every trim page (M001G001…) of those
 * generations. Polite: 3 requests at a time with a pause between them.
 * /catalog/ pages are allowed by carsensor.net/robots.txt.
 */
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import path from "node:path";

const [cacheDir, maker, ...slugs] = process.argv.slice(2);
if (!cacheDir || !maker || !slugs.length) {
  console.error("Usage: node carsensor-crawl.mjs <cacheDir> <maker> <slug> [<slug> …]");
  process.exit(1);
}
const BASE = "https://www.carsensor.net";
const FROM_YEAR = 1980;
const PARALLEL = 3;
const PAUSE_MS = 250;

const exists = (p) => access(p).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fetched = 0;

async function get(url, file) {
  if (await exists(file)) return readFile(file, "utf8");
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(BASE + url, { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "ja" }, signal: AbortSignal.timeout(30_000) });
      if (res.status === 404) return "";
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, html);
      fetched++;
      await sleep(PAUSE_MS);
      return html;
    } catch (e) {
      if (attempt >= 4) {
        console.error(`  ! ${url}: ${e.message}`);
        return "";
      }
      await sleep(2000 * attempt);
    }
  }
}

/** Runs the jobs, PARALLEL at a time. */
async function pool(jobs) {
  let i = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (i < jobs.length) await jobs[i++]();
  }));
}

for (const slug of slugs) {
  const dir = path.join(cacheDir, maker, slug);
  const model = await get(`/catalog/${maker}/${slug}/`, path.join(dir, "model.html"));
  if (!model) {
    console.log(`${slug}: no model page`);
    continue;
  }
  const gens = [...new Set([...model.matchAll(new RegExp(`/catalog/${maker}/${slug}/(F\\d+)/"`, "g"))].map((m) => m[1]))].sort();
  let pages = 0;
  for (const f of gens) {
    const html = await get(`/catalog/${maker}/${slug}/${f}/`, path.join(dir, f, "generation.html"));
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
    const years = [...title.matchAll(/(\d{4})年/g)].map((m) => Number(m[1]));
    const end = /～\s*(生産|現在)|～[^0-9]*モデル/.test(title) && years.length === 1 ? 9999 : Math.max(...years, 0);
    if (end && end < FROM_YEAR) {
      console.log(`${slug} ${f}: ${years.join("–")} skipped (before ${FROM_YEAR})`);
      continue;
    }
    const trims = [...new Set([...html.matchAll(new RegExp(`/catalog/${maker}/${slug}/${f}/(M\\d+G\\d+)/"`, "g"))].map((m) => m[1]))].sort();
    await pool(trims.map((t) => () => get(`/catalog/${maker}/${slug}/${f}/${t}/`, path.join(dir, f, `${t}.html`))));
    pages += trims.length;
    console.log(`${slug} ${f}: ${years.join("–")} ${trims.length} trims`);
  }
  console.log(`${slug}: ${gens.length} generations, ${pages} trim pages (${fetched} downloaded so far)`);
}
