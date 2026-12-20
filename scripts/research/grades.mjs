/**
 * Research helper (not part of the website): turns a generation's trim list
 * (one row per trim, as in data/vehicle-specs/_all-trims/) into the grades of
 * a spec file, following the grades rule in data/vehicle-specs/README.md:
 *
 * - every trim the maker sold is a grade, with its exact name in English
 *   (package grades and special editions included);
 * - different engines, fuels, gearboxes and door counts are separate grades;
 *   when two would have the same name, the name says which one
 *   ("1.0 B (5-door, 5MT)");
 * - only the 2WD and 4WD versions of one grade are its variants.
 */
import { FEATURES, OPTION } from "./features.mjs";
import { colourEn } from "./colours-ja.mjs";

const JP = /[　-ヿ一-鿿＀-￯]/;

const RUN = /[぀-ヿ一-鿿・ー]+/g;

/**
 * One run of Japanese text → English, made only of whole dictionary entries
 * (fewest pieces), so "アドバンス" is never read as "アド" + "バン" (Van).
 * Returns null when the run can't be covered.
 */
function segment(run, dict) {
  const best = Array(run.length + 1).fill(null);
  best[0] = [];
  for (let i = 0; i < run.length; i++) {
    if (!best[i]) continue;
    if (run[i] === "・" || run[i] === "ー") {
      if (!best[i + 1] || best[i + 1].length > best[i].length) best[i + 1] = best[i];
      continue;
    }
    for (let j = i + 1; j <= run.length; j++) {
      const en = dict.get(run.slice(i, j));
      if (en === undefined) continue;
      const next = en ? [...best[i], en] : best[i];
      if (!best[j] || best[j].length > next.length) best[j] = next;
    }
  }
  return best[run.length]?.join(" ") ?? null;
}

/** Unknown Japanese runs in a name (for building the dictionary). */
export function unknownRuns(name, dictObj) {
  const dict = new Map(Object.entries(dictObj));
  return [...name.normalize("NFKC").matchAll(RUN)].map((m) => m[0]).filter((r) => segment(r, dict) === null);
}

/** Japanese words in grade names → English (see names-ja.mjs). */
export function translator(dictObj) {
  const dict = new Map(Object.entries(dictObj));
  return (name) => {
    let s = name.normalize("NFKC");
    // "販売累計350万台記念車": 3.5 million sold
    // "SシングルJロー": Carsensor's short form of "Super Single Just Low"
    s = s.replace(/SシングルJロー/g, "スーパーシングルジャストロー");
    // "3列車": with three rows of seats (X-Trail T32)
    s = s.replace(/(\d)列車/g, " $1-Row ");
    s = s.replace(/販売累計(\d+)万台記念車/g, (_m, n) => ` ${Number(n) / 100} Million Sales Anniversary `);
    // "Lパッケージ (L Package)": the English given next to the Japanese
    // ("(5-door, 4AT)" and "(CVT)" are suffixes, not translations)
    s = s.replace(/(?:^|\s)([^\s()]*[　-ヿ一-鿿][^()]*?)\s*\(([^()　-ヿ一-鿿]+)\)/g, (m, _jp, en) =>
      /^\s*(\d-door|\d?(AT|MT|CVT|DCT|AMT))\b/.test(en) ? m : ` ${en}`,
    );
    s = s.replace(RUN, (run) => {
      const en = segment(run, dict);
      return en === null ? run : ` ${en} `;
    });
    return s
      .replace(/[“”"]/g, "")
      .replace(/\s*・\s*/g, " ")
      .replace(/\s+/g, " ")
      .replace(/(\d+) th\b/g, "$1th")
      .replace(/\s+\)/g, ")")
      .replace(/\(\s+/g, "(")
      .replace(/^(\d\.\d)(?=[A-Za-z])/, "$1 ")
      .trim()
      // "Hybrid 1.5 DX" → "1.5 Hybrid DX": the engine size always comes first
      .replace(/^([A-Za-z][A-Za-z+ -]*?) (\d\.\d)\b ?/, "$2 $1 ")
      .trim();
  };
}

export const untranslated = (name) => JP.test(name);

const TRANS_SHORT = { automatic: "AT", manual: "MT", cvt: "CVT", dct: "DCT", amt: "AMT" };
const DOORS = /\((?:(\d)-door)(?:,\s*([^)]+))?\)/;
const TRANS_SUFFIX = /\((\d?(?:AT|MT|CVT|DCT|AMT|SMT))\)/;

/** Pulls "(5-door, 4AT)", "(CVT)" and "(3-door)" suffixes out of a name. */
function splitSuffix(name) {
  let doors = null;
  let trans = null;
  let base = name;
  const d = base.match(DOORS);
  if (d) {
    doors = Number(d[1]);
    trans = d[2]?.trim() ?? null;
    base = base.replace(d[0], "");
  }
  const t = base.match(TRANS_SUFFIX);
  if (t) {
    trans = t[1];
    base = base.replace(t[0], "");
  }
  return { base: base.replace(/\s+/g, " ").trim(), doors, trans };
}

// "4WD", "E-Four", "E-Four advanced", "i-Four", "Four", Nissan's "ATTESA" and
// "e-4ORCE", Nissan's "-four" ("14e-four") and a "4" on the grade name right
// before "4WD" ("20L4 4WD", "G-4 4WD"): the words that say a trim is the 4WD one
const FOUR_WD = /-four(?=\s|$)|(?<=[A-Za-z])-?4(?=\s+4WD\b)|\s*\b(?:Full-time\s+|Part-time\s+)?4WD\b|\s*\b(?:[iE]-)?Four(?:\s+advanced)?(?=\s|$)|\s*\bATTESA(?:\s+E-TS)?(?=\s|$)|\s*\be-4ORCE(?=\s|$)/gi;
const driveless = (s) => s.replace(FOUR_WD, " ").replace(/\s+/g, " ").trim();

/** First number of "1.5 X" style names: the engine size in the name, if any. */
const ccPrefix = /^(\d\.\d)\s+/;

const sortFuel = { petrol: 0, diesel: 1, hybrid: 2, plugin_hybrid: 3, electric: 4 };

/**
 * trims: [{ name (English or Japanese), engineCode, engineCc, fuelType,
 *   transmission, driveType, powerKw, torqueNm, fuelEconomy, weightKg, seats,
 *   features: { key: value }, doors?, transRaw?, price?, order? }]
 * Returns { grades, featureKeys, problems }.
 */
export function buildGrades(trims, { translate, prefix = "" , mergeBody = false }) {
  const problems = [];
  // 1. English names, suffixes split off, duplicates (same trim in several
  //    facelift periods) dropped: the first one listed is kept.
  const seen = new Map();
  const rows = [];
  trims.forEach((t, order) => {
    const en = translate(t.name);
    if (untranslated(en)) problems.push(`untranslated: ${t.name} → ${en}`);
    const s = splitSuffix(en);
    // A trim with no grade name ("1.5", "2.0 4WD"): the base model
    if (/^\d\.\d( 4WD)?$/.test(s.base)) s.base = s.base.replace(/^(\d\.\d)/, "$1 Standard");
    const row = {
      ...t,
      order: t.order ?? order,
      en: (prefix ? `${prefix} ${s.base}` : s.base).trim(),
      doors: t.doors ?? s.doors,
      transRaw: t.transRaw ?? s.trans ?? (t.transmission ? TRANS_SHORT[t.transmission] : null),
    };
    // Engine size to the nearest 50 cc: catalogues list the same engine as 1494 and 1496 cc
    const key = [row.en.toLowerCase(), row.doors, row.transmission, row.fuelType, row.engineCc ? Math.round(row.engineCc / 50) : null, row.driveType].join("|");
    // The same trim in an older facelift period: keep its model code too ("CBA-…" and "DBA-…")
    if (seen.has(key)) {
      const kept = seen.get(key);
      if (t.modelCode && !kept.modelCodes.includes(t.modelCode)) kept.modelCodes.push(t.modelCode);
      return;
    }
    row.modelCodes = t.modelCodes ?? (t.modelCode ? [t.modelCode] : []);
    seen.set(key, row);
    rows.push(row);
  });

  // 1b. mergeBody: a grade is the trim name only. The gearbox and door versions of one
  //     trim ("R3M 4WD (3-door, 5MT)", "R3M 4WD (5-door, 4AT)") become one grade; its
  //     specs come from the automatic, most-doors version (the first listed when equal),
  //     and it keeps the model codes and colours of all of them.
  if (mergeBody) {
    const groups = new Map();
    for (const r of rows) {
      const k = [r.en.toLowerCase(), r.fuelType, r.engineCc ? Math.round(r.engineCc / 50) : null, r.driveType].join("|");
      groups.set(k, [...(groups.get(k) ?? []), r]);
    }
    const rank = (r) => [r.transmission === "manual" ? 1 : 0, -(r.doors ?? 0), r.order];
    const cmp = (a, b) => { const x = rank(a), y = rank(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
    rows.length = 0;
    for (const g of groups.values()) {
      const [best, ...rest] = g.slice().sort(cmp);
      for (const r of rest) {
        for (const c of r.modelCodes) if (!best.modelCodes.includes(c)) best.modelCodes.push(c);
        for (const c of r.colours ?? []) if (!(best.colours ?? []).some((x) => x.ja === c.ja)) best.colours = [...(best.colours ?? []), c];
      }
      best.order = Math.min(...g.map((r) => r.order));
      best.doors = null;
      rows.push(best);
    }
    rows.sort((a, b) => a.order - b.order);
  }

  // 2. Pair each 4WD trim with the 2WD version of the same grade
  const twos = rows.filter((r) => r.driveType !== "4wd");
  const fours = rows.filter((r) => r.driveType === "4wd");
  const units = twos.map((r) => ({ two: r, four: null }));
  const leftover = [];
  for (const f of fours) {
    const base = driveless(f.en).toLowerCase();
    const cands = units.filter((u) => !u.four && driveless(u.two.en).toLowerCase() === base && u.two.fuelType === f.fuelType && (u.two.doors ?? 0) === (f.doors ?? 0));
    const best =
      cands.find((u) => u.two.transmission === f.transmission && u.two.engineCc === f.engineCc) ??
      cands.find((u) => u.two.transmission === f.transmission) ??
      cands.find((u) => u.two.engineCc === f.engineCc) ??
      (cands.length === 1 ? cands[0] : cands.find((u) => u.two.transmission !== "manual"));
    if (best) best.four = f;
    else leftover.push({ two: null, four: f });
  }
  const all = [...units, ...leftover].map((u) => ({ ...u, main: u.two ?? u.four }));

  // 3. Names: the 2WD name (or the 4WD one when there's no 2WD version);
  //    the engine size in front is dropped when every grade stays unique
  //    without it; doors and gearbox are added only where names would clash.
  for (const u of all) u.name = u.main.en;
  const noCc = all.map((u) => u.name.replace(ccPrefix, ""));
  const clashes = (names) => {
    const groups = new Map();
    all.forEach((u, i) => groups.set(names[i].toLowerCase(), [...(groups.get(names[i].toLowerCase()) ?? []), u]));
    return [...groups.values()].filter((g) => g.length > 1);
  };
  const distinct = (names) => new Set(names.map((n) => n.toLowerCase())).size;
  if (all.every((_u, i) => noCc[i]) && distinct(noCc) === distinct(all.map((u) => u.name))) all.forEach((u, i) => (u.name = noCc[i]));
  for (const group of clashes(all.map((u) => u.name))) {
    const differs = (pick) => new Set(group.map((u) => pick(u.main))).size > 1;
    const parts = [
      differs((m) => m.doors) && ((m) => (m.doors ? `${m.doors}-door` : null)),
      differs((m) => m.transRaw) && ((m) => m.transRaw),
      differs((m) => m.fuelType) && ((m) => (m.fuelType === "diesel" ? "Diesel" : m.fuelType === "petrol" ? "Petrol" : m.fuelType)),
    ].filter(Boolean);
    // Two engines sold under one name ("1.8" = 7A-FE and 4S-FE): the engine code too
    const label = (u) => parts.map((p) => p(u.main)).join("|");
    if (differs((m) => m.engineCode) && new Set(group.map(label)).size < group.length) parts.push((m) => m.engineCode);
    for (const u of group) {
      const extra = parts.map((p) => p(u.main)).filter(Boolean);
      if (extra.length) u.name = `${u.name} (${extra.join(", ")})`;
    }
  }
  // Anything still clashing gets a number, so the import never refuses it
  for (const group of clashes(all.map((u) => u.name))) {
    problems.push(`same name after suffixes: ${group[0].name} ×${group.length}`);
    group.forEach((u, i) => i > 0 && (u.name = `${u.name} ${i + 1}`));
  }

  // 4. Order: petrol before diesel and hybrid, smaller engines first, then
  //    the cheaper trim (or the order given)
  all.sort(
    (a, b) =>
      (sortFuel[a.main.fuelType] ?? 9) - (sortFuel[b.main.fuelType] ?? 9) ||
      (a.main.engineCc ?? 0) - (b.main.engineCc ?? 0) ||
      (a.main.price ?? 0) - (b.main.price ?? 0) ||
      a.main.order - b.main.order,
  );

  const variant = (t, named) => {
    const v = {
      ...(named ? { name: t.driveType === "4wd" ? (/E-Four/i.test(t.en) ? "4WD (E-Four)" : "4WD") : "2WD" } : {}),
      engineCode: t.engineCode ?? null,
      engineCc: t.engineCc ?? null,
      fuelType: t.fuelType ?? null,
      transmission: t.transmission ?? null,
      driveType: t.driveType ?? null,
      powerKw: t.powerKw ?? null,
      torqueNm: t.torqueNm ?? null,
      fuelEconomy: t.fuelEconomy ?? null,
      weightKg: t.weightKg ?? null,
      seats: t.seats ?? null,
    };
    if (t.dimensions) v.dimensions = t.dimensions;
    Object.assign(v, sizeFields(t));
    return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && x !== undefined));
  };

  // Long names are cut to 80 characters; where that would make two names the same,
  // the middle is cut instead (start … last words), keeping what tells them apart
  const midCut = (n) => {
    const tail = n.slice(-24).replace(/^\S*\s/, "");
    return `${n.slice(0, 79 - tail.length).replace(/\s+\S*$/, "")}…${tail}`;
  };
  const cut = (n) => n.slice(0, 80);
  const cutCount = new Map();
  for (const u of all) cutCount.set(cut(u.name).toLowerCase(), (cutCount.get(cut(u.name).toLowerCase()) ?? 0) + 1);
  const grades = all.map((u) => {
    const features = { ...(u.four?.features ?? {}), ...(u.two?.features ?? {}) };
    return {
      name: cutCount.get(cut(u.name).toLowerCase()) > 1 ? midCut(u.name) : cut(u.name),
      variants: [u.two, u.four].filter(Boolean).map((t) => variant(t, Boolean(u.two && u.four))),
      ...gradeExtras(u.two ?? u.four, u.two ? u.four : null),
      features,
    };
  });

  // Features: only those some grade has (a ✓ or "Option") are listed
  const used = new Set();
  for (const g of grades) for (const [k, v] of Object.entries(g.features)) if (v === true || (v && typeof v === "object") || typeof v === "string") used.add(k);
  const featureKeys = Object.keys(FEATURES).filter((k) => used.has(k));
  for (const g of grades) g.features = Object.fromEntries(featureKeys.map((k) => [k, g.features[k] ?? null]));
  return { grades, featureKeys, problems };
}

/** Rim diameter in inches from a tyre size: "185/70R14" → 14, "7.00R16-12PR" → 16, "6.50-16" → 16. */
export function wheelInches(tyre) {
  const t = String(tyre ?? "");
  const m = t.match(/Z?R(\d{2})(?!\d)/) ?? t.match(/^\d+(?:\.\d+)?-(\d{2})(?!\d)/);
  return m ? Number(m[1]) : null;
}

/** Model codes, tyres and wheel sizes of one variant (rear only when it differs). */
export function sizeFields(t) {
  const out = {};
  if (t.modelCodes?.length) out.modelCodes = t.modelCodes;
  if (t.tyreFront) {
    out.tyreFront = t.tyreFront;
    out.wheelSize = wheelInches(t.tyreFront);
    if (t.tyreRear && t.tyreRear !== t.tyreFront) {
      out.tyreRear = t.tyreRear;
      const r = wheelInches(t.tyreRear);
      if (r !== out.wheelSize) out.wheelSizeRear = r;
    }
  }
  return Object.fromEntries(Object.entries(out).filter(([, x]) => x !== null && x !== undefined));
}

export const LEATHER = { en: "Leather", si: "සම්", ta: "தோல்" };

/** Seat material (only when the catalogue lists leather seats as standard) and body colours of a grade. */
export function gradeExtras(main, other) {
  const out = {};
  if (main.leather === true) out.interior = { seatMaterial: LEATHER };
  const colours = [];
  for (const c of [...(main.colours ?? []), ...(other?.colours ?? [])]) {
    if (!colours.some((x) => x.ja === c.ja)) colours.push({ ja: c.ja, en: colourEn(c.ja), ...(c.option ? { option: true } : {}) });
  }
  if (colours.length) out.colours = colours;
  return out;
}

/** The generation's feature list for the spec file. */
export const featureList = (keys) => keys.map((key) => ({ key, section: FEATURES[key].section, label: FEATURES[key].label }));

export { OPTION };
