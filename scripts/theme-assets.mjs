// Lists the seasonal theme images / Lottie files in public/themes/<theme>/ and
// writes components/themes/asset-manifest.json. Runs before `next dev` and
// `next build`, so dropping a new file into the folder is all that is needed.
// When several files share a name, the order of preference is:
// Lottie .json, then .webp, then .png, then .svg (.mp3 / .ogg for sounds).
import { readdirSync, statSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { join, extname, basename } from "node:path";

const root = join(process.cwd(), "public", "themes");
const out = join(process.cwd(), "components", "themes", "asset-manifest.json");
const RANK = { ".json": 0, ".webp": 1, ".png": 2, ".svg": 3, ".mp3": 0, ".ogg": 1, ".m4a": 2 };

const manifest = {};
if (existsSync(root)) {
  for (const theme of readdirSync(root).sort()) {
    const dir = join(root, theme);
    if (!statSync(dir).isDirectory()) continue;
    const best = {};
    for (const file of readdirSync(dir)) {
      const ext = extname(file).toLowerCase();
      if (!(ext in RANK)) continue;
      const name = basename(file, extname(file)).toLowerCase();
      const v = Math.round(statSync(join(dir, file)).mtimeMs / 1000).toString(36);
      if (!best[name] || RANK[ext] < best[name].rank) best[name] = { rank: RANK[ext], url: `/themes/${theme}/${file}?v=${v}` };
    }
    const names = Object.keys(best).sort();
    if (names.length) manifest[theme] = Object.fromEntries(names.map((n) => [n, best[n].url]));
  }
}

const text = JSON.stringify(manifest, null, 2) + "\n";
if (!existsSync(out) || readFileSync(out, "utf8") !== text) {
  writeFileSync(out, text);
  console.log(`Seasonal theme assets: ${Object.values(manifest).reduce((n, m) => n + Object.keys(m).length, 0)} file(s) listed`);
}
