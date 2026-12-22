/**
 * Research helper: finds Wikimedia Commons photos (exterior front, exterior
 * rear and interior) for every generation of the given spec files and saves
 * them with author and licence. Only CC BY, CC BY-SA, CC0 and public domain
 * files are used. Generations that already have photos are left alone.
 *
 *   node scripts/research/commons-photos.mjs toyota-allion [toyota-… ]
 *
 * Hints in scripts/research/toyota-models.mjs and nissan-models.mjs: "commons": ["Toyota Allion
 * (T260)"] on a generation chooses its categories by hand; "aliases":
 * ["Yaris"] on a model also searches its export names.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { MODELS } from "./models.mjs";

const API = "https://commons.wikimedia.org/w/api.php";
const UA = "VehicleSpecsResearch/1.0 (one-off research script)";
const DIR = path.join(process.cwd(), "data", "vehicle-specs");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Export names and category hints of the models whose files aren't in toyota-models.mjs */
const ALIASES = { Vitz: ["Yaris"], Aqua: ["Prius c"], Passo: ["Daihatsu Boon"], Yaris: [] };
const HINTS = {
  "honda-civic": { SL: ["Honda Civic (1979) hatchback", "Honda Civic (1979) sedan", "Honda Civic (1979)"], AG: ["Honda Civic (1983) hatchback", "Honda Civic (1983) sedan", "Honda Civic (1983)"] },
  "toyota-passo": { C10: ["Daihatsu Boon (M300)"], C30: ["Toyota Passo (AC30)", "Daihatsu Boon (M600)"] },
  "toyota-yaris": { XP210: ["Toyota Yaris (XP210)"] },
  "nissan-dualis": { J11: ["Nissan Qashqai (J11)"], J12: ["Nissan Qashqai (J12)"] },
  "nissan-navara": { D40: ["Nissan Navara (D40)"] },
  "nissan-pathfinder": { R51: ["Nissan Pathfinder (R51)"] },
  "nissan-patrol": { 160:["Nissan Patrol (160)"], 260: ["Nissan Patrol (260)"], Y62: ["Nissan Patrol (Y62)"] },
};

/**
 * Words that, right after the model name, mean another model ("Toyota Yaris
 * Cross", "Toyota Corolla Fielder"): such categories are skipped unless the
 * word is part of the model's own name.
 */
const SUBMODELS = new Set(
  "cross fielder axio spacio runx rumion levin trueno verso ii iq van touring sport sports sportivo ativ ia ed exiv coupe carib marino cielo liftback hardtop wagon estate gr majesta athlete royal comfort prado cygnus pickup pick surf noah alpha phv prime c v plus zio blit qualis regius sette moda luminas emina lucida hybrid crossover sedan".split(" "),
);

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: "json", formatversion: "2", ...params })}`;
  for (let attempt = 1; ; attempt++) {
    let wait = 5000 * attempt;
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
      if (res.status === 429 || res.status >= 500) {
        wait = Math.max(wait, Number(res.headers.get("retry-after") ?? 0) * 1000);
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      await sleep(1000); // about one request a second (Wikimedia API etiquette)
      return json;
    } catch (e) {
      if (attempt >= 6) throw e;
      await sleep(wait);
    }
  }
}

const strip = (html) =>
  String(html ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const LICENCE_OK = /^(CC BY(-SA)? \d(\.\d)?( [a-z]{2})?|CC BY(-SA)?|CC0|Public domain|PD)/i;
const LICENCE_BAD = /NC|ND|GFDL only|fair use/i;

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const brandName = (name) => (/^(Daihatsu|Lexus|Subaru|Nissan|Datsun|Infiniti|Honda|Acura)\b/i.test(name) ? name : `Toyota ${name}`);

/** Codes that identify the generation in a file or category name: XP90, NCP91, KSP90… */
const genCodes = (gen) => [gen.code, ...(gen.chassisCodes ?? []), gen.localName].filter(Boolean).map(norm);
const mentions = (text, gen) => {
  const t = ` ${norm(text)} `;
  return genCodes(gen).some((c) => c.length >= 3 && t.includes(` ${c} `));
};

/** Commons categories that look like this generation's. */
async function findCategories(models, gen) {
  if (gen.commons?.length) return gen.commons.map((c) => `Category:${c.replace(/^Category:/, "")}`);
  const seen = new Set();
  for (const model of models)
    for (const q of [`${brandName(model)} ${gen.code}`, `${brandName(model)} ${gen.localName ?? ""}`, brandName(model)]) {
      const r = await api({ action: "query", list: "search", srnamespace: "14", srlimit: "30", srsearch: q });
      for (const s of r.query?.search ?? []) seen.add(s.title);
    }
  const prefixes = models.map((m) => norm(brandName(m)));
  const own = new Set(models.flatMap((m) => norm(m).split(" ")));
  return [...seen]
    .map((title) => {
      const t = norm(title.replace(/^Category:/, ""));
      const prefix = prefixes.find((p) => t === p || t.startsWith(`${p} `));
      if (!prefix) return null;
      const next = t.slice(prefix.length).trim().split(" ")[0];
      if (next && SUBMODELS.has(next) && !own.has(next)) return null;
      // Whole words only ("toyota" contains "toy")
      if (/\b(engines?|logos?|emblems?|police|taxis?|race|racing|rally|rallying|competition|model cars?|toys?|advertisements?|by year|by country|by colou?r)\b|\bin [a-z ]+$/.test(t)) return null;
      let score = 0;
      if (mentions(t, gen)) score += 10;
      const years = t.match(/\b(19|20)\d\d\b/g);
      if (years && gen.productionStart && years.some((y) => Math.abs(Number(y) - gen.productionStart) <= 1)) score += 3;
      return score >= 3 ? { title, score } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((s) => s.title);
}

async function filesIn(category, depth = 1) {
  const out = [];
  let cont = {};
  do {
    const r = await api({ action: "query", list: "categorymembers", cmtitle: category, cmtype: "file|subcat", cmlimit: "200", ...cont });
    for (const m of r.query?.categorymembers ?? []) {
      if (m.ns === 6) out.push(m.title);
      else if (m.ns === 14 && depth > 0 && out.length < 400 && !/\b(cross|gr|grmn|engines?|competition|rally|racing|police|taxi|models?|toys?|advertisements?|modified|tuned)\b/i.test(m.title))
        out.push(...(await filesIn(m.title, depth - 1)));
    }
    cont = r.continue ?? null;
  } while (cont && out.length < 400);
  return out;
}

async function searchFiles(q) {
  const r = await api({ action: "query", list: "search", srnamespace: "6", srlimit: "50", srsearch: q });
  return (r.query?.search ?? []).map((s) => s.title);
}

async function details(titles) {
  const out = [];
  for (let i = 0; i < titles.length; i += 50) {
    const r = await api({ action: "query", prop: "imageinfo", iiprop: "extmetadata|size|mime", titles: titles.slice(i, i + 50).join("|") });
    for (const p of r.query?.pages ?? []) {
      const ii = p.imageinfo?.[0];
      if (!ii) continue;
      const md = ii.extmetadata ?? {};
      out.push({
        title: p.title,
        width: ii.width,
        height: ii.height,
        mime: ii.mime,
        license: strip(md.LicenseShortName?.value),
        artist: strip(md.Artist?.value) || strip(md.Credit?.value),
        description: strip(md.ImageDescription?.value).slice(0, 300),
      });
    }
  }
  return out;
}

const usable = (f) => /^image\/(jpeg|png|webp)$/.test(f.mime) && f.width >= 800 && f.width >= f.height && LICENCE_OK.test(f.license) && !LICENCE_BAD.test(f.license) && f.artist;

function kind(f) {
  const t = `${f.title.replace(/^File:/, "")} ${f.description}`;
  const l = t.toLowerCase();
  // Whole words only ("toyota" contains "toy"). Engine codes such as 1KR-FE in a name mean an engine photo.
  if (/\b\d[A-Z]{1,3}-[A-Z]{1,5}\b/.test(t) && !/\bfront|rear|interior\b/i.test(t)) return null;
  if (/\b(engines?|engine bay|motor|motorraum|badges?|emblems?|logos?|wheels?|rims?|tyres?|tires?|lamps?|lights?|headlights?|taillights?|grille|details?|crash|accident|wreck|wrecked|damaged|burnt|burned|toys?|model car|miniature|minicar|tomica|brochure|advert|plates?|trunk|boot|luggage|key|meter|gauges?|steering wheel|seat belt|shift|gear lever|navigation|audio|stereo|pedals?|cut ?away|chassis|garage|panorama|hdri|360)\b/.test(l)) return null;
  if (/\b(dashboard|cockpit|instrument panel|armaturenbrett)\b/.test(l)) return "dashboard";
  if (/\b(interior|inside|innen|innenraum|innenansicht|cabin|seats|int)\b|インテリア|内装|室内|車内/.test(l)) return "interior";
  if (/\b(rear|back|heck|hinten|hinteransicht|rr|rearview)\b|リア|後ろ|後部/.test(l)) return "exterior_rear";
  if (/\b(side view|profile|seitenansicht)\b/.test(l)) return "exterior_side";
  return "exterior_front";
}

function best(files, k, gen) {
  const score = (f) => (mentions(f.title, gen) ? 2 : 0) + (k === "exterior_front" && /\b(front|fr|frontansicht)\b/i.test(f.title) ? 2 : 0) + (/\b(night|modified|custom|tuned|rally|race|lowered|prototype|concept|show|salon|expo|exhibition)\b/i.test(f.title) ? -3 : 0) + (/&|\band\b|\bvs\.?\b|comparison/i.test(f.title) ? -3 : 0);
  return files.filter((f) => kind(f) === k).sort((a, b) => score(b) - score(a) || Math.min(b.width, 3000) - Math.min(a.width, 3000))[0];
}

export async function photosFor(models, gen) {
  const cats = await findCategories(models, gen);
  const titles = [...new Set((await Promise.all(cats.map((c) => filesIn(c)))).flat())];
  const files = (await details(titles)).filter(usable);
  const chosen = [best(files, "exterior_front", gen), best(files, "exterior_rear", gen), best(files, "interior", gen) ?? best(files, "dashboard", gen)].filter(Boolean);

  // No interior in the categories: search the files themselves, keeping only
  // those whose name or description names this generation
  if (!chosen.some((f) => ["interior", "dashboard"].includes(kind(f)))) {
    const found = new Set();
    for (const model of models)
      for (const q of [`${brandName(model)} ${gen.code} interior`, `${brandName(model)} ${gen.localName ?? gen.code} interior`, `${brandName(model)} ${gen.code} dashboard`])
        for (const t of await searchFiles(q)) found.add(t);
    const extra = (await details([...found].filter((t) => !titles.includes(t)))).filter((f) => usable(f) && mentions(`${f.title} ${f.description}`, gen) && models.some((m) => norm(`${f.title} ${f.description}`).includes(norm(m))));
    const inside = best(extra, "interior", gen) ?? best(extra, "dashboard", gen);
    if (inside) chosen.push(inside);
  }
  return {
    cats,
    images: chosen.map((f) => ({
      url: `https://commons.wikimedia.org/wiki/${encodeURI(f.title.replace(/ /g, "_")).replace(/\?/g, "%3F")}`,
      category: kind(f),
      credit: `Photo: ${f.artist.slice(0, 200)} / Wikimedia Commons`,
      license: f.license.slice(0, 120),
    })),
  };
}

if (process.argv[1]?.endsWith("commons-photos.mjs")) {
  for (const name of process.argv.slice(2)) {
    const file = path.join(DIR, `${name}.json`);
    const data = JSON.parse(await readFile(file, "utf8"));
    const cfg = MODELS.find((m) => m.file === name);
    const models = [data.model, ...(cfg?.aliases ?? ALIASES[data.model] ?? [])].map((m) => (data.brand === "Toyota" || /^(Nissan|Datsun|Infiniti|Honda|Acura) /.test(m) ? m : `${data.brand} ${m}`));
    for (const g of data.generations) {
      if (g.images?.length) {
        console.log(`${name} ${g.code}: has ${g.images.length} photos, kept`);
        continue;
      }
      try {
        const hints = cfg?.gens.find((x) => x.code === g.code)?.commons ?? HINTS[name]?.[g.code];
        const { images, cats } = await photosFor(models, { ...g, commons: hints });
        if (images.length) g.images = images;
        // Saved after every generation, so a stalled run keeps what it found
        await writeFile(file, JSON.stringify(data, null, 2) + "\n");
        console.log(`${name} ${g.code}: ${images.length} photos (${images.map((i) => i.category).join(", ") || "none"}) from ${cats.join(", ") || "no category found"}`);
      } catch (e) {
        console.log(`${name} ${g.code}: photo search failed (${e.message})`);
      }
    }
    await writeFile(file, JSON.stringify(data, null, 2) + "\n");
  }
}
