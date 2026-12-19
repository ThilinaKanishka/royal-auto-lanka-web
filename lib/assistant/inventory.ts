/**
 * Vehicle Assistant: "What vehicles do you have?" (no database, no AI).
 *
 * `readInventoryQuery()` reads the filters in a question (brand, car / SUV /
 * van, hybrid, budget, year); `filterInventory()` picks the matching vehicles
 * from our stock, newest arrivals first. Both are pure, so the tests can run
 * them without a database.
 */
import type { Vehicle } from "../vehicles";
import type { Catalog } from "./parser";
import { INVENTORY_WORDS } from "./synonyms";
import { hasSinhala, hasTamil, normalize, tokenize } from "./text";

export type BodyGroup = keyof typeof INVENTORY_WORDS.body;
export type FuelFilter = keyof typeof INVENTORY_WORDS.fuel;

/** Body types (from the spec data) in each group people ask for. */
export const BODY_GROUPS: Record<BodyGroup, string[]> = {
  car: ["sedan", "hatchback", "wagon", "coupe", "convertible"],
  suv: ["suv"],
  van: ["van", "minivan"],
  pickup: ["pickup"],
};

export type InventoryQuery = {
  body: BodyGroup | null;
  fuel: FuelFilter | null;
  /** rupees */
  minPrice: number | null;
  maxPrice: number | null;
  yearFrom: number | null;
  yearTo: number | null;
  /** a brand from the spec catalog; brands only in our stock are found from `words` */
  brand: string | null;
  /** words of the question (normalised) */
  words: string[];
  /** a word for "vehicle" (wahana, car, වාහන, வாகனம்) */
  noun: boolean;
  /** a "what / have / available / buy" word (monawada, thiyena, gawa, உள்ளன) */
  asks: boolean;
};

export type StockVehicle = Pick<Vehicle, "slug" | "brand" | "model" | "manufactureYear" | "price" | "fuel" | "sold" | "addedDate">;

const isScript = (s: string) => hasSinhala(s) || hasTamil(s);

/** Latin words and phrases match whole words; Sinhala and Tamil match anywhere. */
function makeMatcher(norm: string) {
  const padded = ` ${tokenize(norm).join(" ")} `;
  return (list: readonly string[]) =>
    list.some((w) => {
      const n = normalize(w);
      return n && (isScript(n) ? norm.includes(n) : padded.includes(` ${tokenize(n).join(" ")} `));
    });
}

/** One token is (or, in Sinhala / Tamil, starts with or contains) a word of the list. */
function tokenIs(tok: string | undefined, list: readonly string[]) {
  if (!tok) return false;
  return list.some((w) => {
    const n = normalize(w);
    return isScript(n) ? tok.includes(n) : tok === n;
  });
}

/** A few tokens around position `i`, plus the phrases they make ("less than", "ta adu"). */
function near(tokens: string[], from: number, to: number, list: readonly string[]) {
  const win = tokens.slice(Math.max(0, from), Math.min(tokens.length, to + 1));
  if (win.some((t) => tokenIs(t, list))) return true;
  const joined = ` ${win.join(" ")} `;
  return list.some((w) => {
    const n = normalize(w);
    return !isScript(n) && n.includes(" ") && joined.includes(` ${n} `);
  });
}

const W = INVENTORY_WORDS;
const UNITS: [readonly string[], number][] = [
  [W.lakh, 100_000],
  [W.million, 1_000_000],
  [W.crore, 10_000_000],
];
/** "50lakhs", "8mn", "5m": a unit typed straight after the number */
const SUFFIX_UNITS: [RegExp, number][] = [
  [/^(lakhs?|laks?|lacs?|lks?|lakshe|laksha)$/, 100_000],
  [/^(million|mn|m|mil)$/, 1_000_000],
  [/^(crores?|kodi|koti)$/, 10_000_000],
];

function unitOf(tok: string | undefined): number | null {
  if (!tok) return null;
  for (const [list, mult] of UNITS) if (tokenIs(tok, list)) return mult;
  return null;
}

/** The budget in the question: "under 50 lakhs", "lakh 80 wage", "40-60 lakhs", "ලක්ෂ 50ට අඩු", "Rs. 5,000,000". */
function readBudget(tokens: string[]): { min: number | null; max: number | null } {
  type Amount = { value: number; at: number; end: number };
  const amounts: Amount[] = [];
  const isNum = (t: string | undefined) => !!t && /^\d+(\.\d+)?/.test(t);
  for (let i = 0; i < tokens.length; i++) {
    const m = tokens[i].match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!m) continue;
    const n = Number(m[1]);
    const suffix = m[2];
    if (/^(19[6-9]\d|20[0-3]\d)$/.test(m[1]) && !suffix) continue; // a year
    let mult: number | null = null;
    let end = i;
    for (const [re, x] of SUFFIX_UNITS) if (re.test(suffix)) mult = x;
    if (!mult && suffix && !isScript(suffix) && !/^(ta|t|k|ak|ka|n)$/.test(suffix)) continue; // "7seater", "2wd"
    if (!mult && unitOf(tokens[i + 1])) [mult, end] = [unitOf(tokens[i + 1]), i + 1];
    // "40 60 lakhs", "40 to 60 lakhs", "40 saha 60 lakhs": the unit after the second number counts for both
    if (!mult && isNum(tokens[i + 1]) && unitOf(tokens[i + 2])) mult = unitOf(tokens[i + 2]);
    if (!mult && /^(to|and|saha|ida|idan|wenakam|muthal|varai)$/.test(tokens[i + 1] ?? "") && isNum(tokens[i + 2]) && unitOf(tokens[i + 3]))
      mult = unitOf(tokens[i + 3]);
    if (!mult && unitOf(tokens[i - 1])) mult = unitOf(tokens[i - 1]); // "lakh 80"
    if (!mult && n >= 100_000) mult = 1; // plain rupees
    if (!mult) continue;
    amounts.push({ value: Math.round(n * mult), at: i, end });
  }
  if (!amounts.length) return { min: null, max: null };
  if (amounts.length >= 2) {
    const [a, b] = [amounts[0].value, amounts[1].value].sort((x, y) => x - y);
    return { min: a, max: b };
  }
  const { value, at, end } = amounts[0];
  const from = at - 3;
  const to = end + 3;
  if (near(tokens, from, to, W.around)) return { min: Math.round(value * 0.85), max: Math.round(value * 1.15) };
  if (near(tokens, from, to, W.min) && !near(tokens, from, to, W.max)) return { min: value, max: null };
  return { min: null, max: value };
}

/** The year in the question: "2018", "after 2015", "2015 ta passe", "2015-2018". */
function readYears(tokens: string[]): { from: number | null; to: number | null } {
  const found: { year: number; at: number }[] = [];
  tokens.forEach((t, i) => {
    const m = t.match(/^(19[6-9]\d|20[0-3]\d)(.*)$/);
    if (m && (!m[2] || isScript(m[2]) || /^(ta|t|n|passe|ta passe|wala|model)$/.test(m[2]))) found.push({ year: Number(m[1]), at: i });
  });
  if (!found.length) return { from: null, to: null };
  if (found.length >= 2) {
    const [a, b] = [found[0].year, found[1].year].sort((x, y) => x - y);
    return { from: a, to: b };
  }
  const { year, at } = found[0];
  if (near(tokens, at - 2, at + 2, W.after) || /\+$/.test(tokens[at])) return { from: year, to: null };
  if (near(tokens, at - 2, at + 2, W.before)) return { from: null, to: year };
  return { from: year, to: year };
}

function firstKey<K extends string>(map: Record<K, readonly string[]>, has: (l: readonly string[]) => boolean): K | null {
  for (const k of Object.keys(map) as K[]) if (has(map[k])) return k;
  return null;
}

/** Filters and stock words in a question. `brand` is the catalog brand the parser found. */
export function readInventoryQuery(raw: string, brand: string | null = null): InventoryQuery {
  // "5,000,000" stays one number
  const norm = normalize(String(raw ?? "").replace(/(\d),(?=\d{3}(?!\d))/g, "$1"));
  const tokens = tokenize(norm);
  const has = makeMatcher(norm);
  const budget = readBudget(tokens);
  const years = readYears(tokens);
  const body = firstKey(W.body, has);
  return {
    body,
    fuel: firstKey(W.fuel, has),
    minPrice: budget.min,
    maxPrice: budget.max,
    yearFrom: years.from,
    yearTo: years.to,
    brand,
    words: tokens,
    noun: has(W.nouns) || body !== null,
    asks: has(W.asks),
  };
}

/** True when the question names at least one filter. */
export const hasFilters = (q: InventoryQuery) =>
  Boolean(q.body || q.fuel || q.minPrice || q.maxPrice || q.yearFrom || q.yearTo || q.brand);

// ---------------------------------------------------------------------------
// Filtering our stock
// ---------------------------------------------------------------------------

/**
 * The body type of a vehicle in our stock, from the spec catalog: the catalog
 * model whose name is in the vehicle's model name (longest name wins, so
 * "Corolla Axio" beats "Corolla"; "Axio" also finds "Corolla Axio"), then the
 * generation built in the vehicle's year.
 */
export function vehicleBodyType(v: Pick<Vehicle, "brand" | "model" | "manufactureYear">, catalog: Catalog | null): string | null {
  if (!catalog) return null;
  const brand = normalize(v.brand);
  const model = ` ${tokenize(normalize(v.model)).join(" ")} `;
  let best: Catalog["models"][number] | null = null;
  let bestLen = 0;
  for (const m of catalog.models) {
    if (normalize(m.brand) !== brand) continue;
    const name = tokenize(normalize(m.name)).join(" ");
    const last = name.split(" ").pop()!;
    const len = model.includes(` ${name} `) ? name.length + 100 : model.trim() === last ? name.length : 0;
    if (len > bestLen) [best, bestLen] = [m, len];
  }
  if (!best) return null;
  const gens = best.generations;
  const inYear = gens.find((g) => (g.start ?? 0) <= v.manufactureYear && v.manufactureYear <= (g.end ?? 9999) && g.bodyType);
  return inYear?.bodyType ?? gens.find((g) => g.bodyType)?.bodyType ?? null;
}

/** Brand asked about: the catalog brand, or a brand of a vehicle in our stock named in the question (e.g. Honda). */
export function askedBrand(q: InventoryQuery, stock: Pick<Vehicle, "brand">[]): string | null {
  if (q.brand) return q.brand;
  const words = new Set(q.words);
  const found = [...new Set(stock.map((v) => v.brand))].filter((b) => {
    const t = tokenize(normalize(b));
    return t.length && t.every((x) => words.has(x));
  });
  return found.length === 1 ? found[0] : null;
}

/**
 * Available (not sold) vehicles that match every filter, newest arrivals first.
 * A vehicle whose body type is unknown (its model is not in the spec catalog)
 * counts as a car, but never as an SUV, van or pickup.
 */
export function filterInventory<T extends StockVehicle>(stock: T[], q: InventoryQuery, catalog: Catalog | null): T[] {
  const brand = askedBrand(q, stock);
  return stock
    .filter((v) => {
      if (v.sold) return false;
      if (brand && normalize(v.brand) !== normalize(brand)) return false;
      if (q.fuel && v.fuel !== q.fuel) return false;
      if (q.minPrice && v.price < q.minPrice) return false;
      if (q.maxPrice && v.price > q.maxPrice) return false;
      if (q.yearFrom && v.manufactureYear < q.yearFrom) return false;
      if (q.yearTo && v.manufactureYear > q.yearTo) return false;
      if (q.body) {
        const body = vehicleBodyType(v, catalog);
        if (body ? !BODY_GROUPS[q.body].includes(body) : q.body !== "car") return false;
      }
      return true;
    })
    .sort((a, b) => b.addedDate.localeCompare(a.addedDate));
}
