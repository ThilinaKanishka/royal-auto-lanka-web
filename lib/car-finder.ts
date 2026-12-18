// Client-safe rules for the "Which car suits me?" quiz. Everything here is
// plain scoring on published spec data, so the result is easy to explain.
import type { BodyType, SpecFuel } from "@/lib/specs";

// ---------------------------------------------------------------- Questions
export const QUESTIONS = {
  budget: ["u5", "5to8", "8to12", "12to20", "o20"],
  family: ["1-2", "3-4", "5-6", "7+"],
  distance: ["u20", "20to50", "50to100", "o100"],
  roads: ["city", "village", "hill", "mixed"],
  fuel: ["petrol", "hybrid", "electric", "diesel", "any"],
  body: ["car", "suv", "van", "pickup", "any"],
  priority: ["fuel", "comfort", "space", "maintenance", "resale"],
} as const;

export type QuestionKey = keyof typeof QUESTIONS;
export const QUESTION_ORDER = Object.keys(QUESTIONS) as QuestionKey[];
export type Answers = { [K in QuestionKey]: (typeof QUESTIONS)[K][number] };

/** Short URL keys, so a result link stays readable: ?b=5to8&f=3-4… */
const URL_KEYS: Record<QuestionKey, string> = { budget: "b", family: "f", distance: "d", roads: "r", fuel: "u", body: "t", priority: "p" };

export function answersToQuery(a: Answers): string {
  return new URLSearchParams(QUESTION_ORDER.map((k) => [URL_KEYS[k], a[k]])).toString();
}

/** Reads a shared result link; null unless every answer is present and valid. */
export function answersFromQuery(params: URLSearchParams): Answers | null {
  const out: Partial<Record<QuestionKey, string>> = {};
  for (const k of QUESTION_ORDER) {
    const v = params.get(URL_KEYS[k]);
    if (!v || !(QUESTIONS[k] as readonly string[]).includes(v)) return null;
    out[k] = v;
  }
  return out as Answers;
}

// ---------------------------------------------------------------- Settings
export const WEIGHT_KEYS = ["budget", "seats", "fuel", "body", "economy", "roads", "priority"] as const;
export type WeightKey = (typeof WEIGHT_KEYS)[number];

export type FinderSettings = {
  weights: Record<WeightKey, number>;
  /** "Low maintenance": brands with easy, affordable parts in Sri Lanka */
  lowMaintenanceBrands: string[];
  /** "Resale value": brands that keep their value best */
  strongResaleBrands: string[];
};

export const DEFAULT_FINDER_SETTINGS: FinderSettings = {
  weights: { budget: 3, seats: 3, fuel: 2, body: 2, economy: 1.5, roads: 1.5, priority: 2 },
  lowMaintenanceBrands: ["Toyota", "Honda", "Suzuki", "Nissan", "Daihatsu", "Mitsubishi"],
  strongResaleBrands: ["Toyota", "Honda", "Suzuki"],
};

/** Settings from the database, with defaults for anything missing or invalid. */
export function toFinderSettings(value: unknown): FinderSettings {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const w = (v.weights && typeof v.weights === "object" ? v.weights : {}) as Record<string, unknown>;
  const list = (x: unknown, fallback: string[]) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string" && s.trim() !== "") : fallback);
  return {
    weights: Object.fromEntries(
      WEIGHT_KEYS.map((k) => {
        const n = Number(w[k]);
        return [k, Number.isFinite(n) && n >= 0 && n <= 10 ? n : DEFAULT_FINDER_SETTINGS.weights[k]];
      }),
    ) as FinderSettings["weights"],
    lowMaintenanceBrands: list(v.lowMaintenanceBrands, DEFAULT_FINDER_SETTINGS.lowMaintenanceBrands),
    strongResaleBrands: list(v.strongResaleBrands, DEFAULT_FINDER_SETTINGS.strongResaleBrands),
  };
}

// ---------------------------------------------------------------- Candidates
/** One published generation, summed up for the quiz. */
export type FinderCandidate = {
  brand: string;
  model: string;
  modelSlug: string;
  /** link to its page in Grade Comparison */
  href: string;
  /** e.g. "XP210" or "Aqua NHP10" */
  label: string;
  years: string;
  start: number | null;
  bodyType: BodyType | null;
  priceMin: number | null;
  priceMax: number | null;
  seatsMax: number | null;
  fuels: SpecFuel[];
  bestKmpl: number | null;
  has4wd: boolean;
  maxCc: number | null;
  cover: string | null;
};

const BUDGET_RANGE: Record<Answers["budget"], [number, number]> = {
  u5: [0, 5_000_000],
  "5to8": [5_000_000, 8_000_000],
  "8to12": [8_000_000, 12_000_000],
  "12to20": [12_000_000, 20_000_000],
  o20: [20_000_000, Infinity],
};
const SEATS_NEEDED: Record<Answers["family"], number> = { "1-2": 2, "3-4": 4, "5-6": 6, "7+": 7 };
const DISTANCE_FACTOR: Record<Answers["distance"], number> = { u20: 0.5, "20to50": 1, "50to100": 1.5, o100: 2 };
const BODY_GROUP: Record<Exclude<Answers["body"], "any">, BodyType[]> = {
  car: ["sedan", "hatchback", "wagon", "coupe", "convertible"],
  suv: ["suv"],
  van: ["minivan", "van"],
  pickup: ["pickup"],
};

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const isElectric = (c: FinderCandidate) => c.fuels.length > 0 && c.fuels.every((f) => f === "electric");

function fuelMatches(c: FinderCandidate, fuel: Answers["fuel"]) {
  if (fuel === "any") return true;
  if (fuel === "hybrid") return c.fuels.includes("hybrid") || c.fuels.includes("plugin_hybrid");
  return c.fuels.includes(fuel);
}
function bodyMatches(c: FinderCandidate, body: Answers["body"]) {
  return body === "any" || (c.bodyType !== null && BODY_GROUP[body].includes(c.bodyType));
}

/** Why a vehicle suits the answers: a key in messages tools.finder.reasons, with its values. */
export type Reason = { key: string; values?: Record<string, string | number> };
export type FinderMatch = { candidate: FinderCandidate; score: number; reasons: Reason[] };

/** Each part scores 0–1; the total is their weighted average, out of 100. */
export function scoreCandidate(c: FinderCandidate, a: Answers, s: FinderSettings): FinderMatch {
  const parts: { key: WeightKey; value: number; weight: number; reason?: Reason }[] = [];
  const w = s.weights;

  // Budget: the generation's price range against the chosen band (unknown price = neutral)
  const [lo, hi] = BUDGET_RANGE[a.budget];
  let budget = 0.5;
  let budgetReason: Reason | undefined;
  if (c.priceMin !== null || c.priceMax !== null) {
    const pMin = c.priceMin ?? c.priceMax!;
    const pMax = c.priceMax ?? c.priceMin!;
    if (pMax >= lo && pMin <= hi) {
      budget = 1;
      budgetReason = { key: "budget" };
    } else if (pMax < lo) budget = 0.6;
    else budget = clamp(1 - (pMin - hi) / Math.max(hi, 1));
  }
  parts.push({ key: "budget", value: budget, weight: w.budget, reason: budgetReason });

  // Seats for the family
  const need = SEATS_NEEDED[a.family];
  const seats = c.seatsMax === null ? 0.5 : c.seatsMax >= need ? 1 : c.seatsMax === need - 1 ? 0.3 : 0;
  parts.push({ key: "seats", value: seats, weight: w.seats, reason: c.seatsMax !== null && c.seatsMax >= need && need >= 4 ? { key: "seats", values: { seats: c.seatsMax } } : undefined });

  // Fuel and body type (also used as filters, see findMatches)
  const fuelOk = fuelMatches(c, a.fuel);
  parts.push({ key: "fuel", value: fuelOk ? 1 : 0, weight: w.fuel, reason: fuelOk && a.fuel !== "any" ? { key: `fuel_${a.fuel}` } : undefined });
  const bodyOk = bodyMatches(c, a.body);
  parts.push({ key: "body", value: bodyOk ? 1 : 0, weight: w.body, reason: bodyOk && a.body !== "any" && c.bodyType ? { key: "body", values: { body: c.bodyType } } : undefined });

  // Fuel economy matters more the further you drive (electric counts as best)
  const economy = isElectric(c) ? (a.distance === "o100" ? 0.6 : 1) : c.bestKmpl === null ? 0.4 : clamp((c.bestKmpl - 8) / 17);
  const econReason: Reason | undefined =
    isElectric(c) && a.distance !== "o100"
      ? { key: "electricDaily" }
      : c.bestKmpl !== null && c.bestKmpl >= 18
        ? { key: "economy", values: { kmpl: Math.round(c.bestKmpl * 10) / 10 } }
        : undefined;
  parts.push({ key: "economy", value: economy, weight: w.economy * DISTANCE_FACTOR[a.distance], reason: econReason });

  // Roads: body type, 4WD and engine size stand in for ground clearance
  const tall = c.bodyType === "suv" || c.bodyType === "pickup";
  const roomy = c.bodyType === "minivan" || c.bodyType === "van" || c.bodyType === "wagon";
  let roads = 0.8;
  let roadsReason: Reason | undefined;
  if (a.roads === "city") {
    const small = c.bodyType === "hatchback" || (c.maxCc !== null && c.maxCc <= 1500);
    roads = small ? 1 : tall || c.bodyType === "van" ? 0.5 : 0.75;
    if (small) roadsReason = { key: "city" };
  } else if (a.roads === "village") {
    roads = tall || c.has4wd ? 1 : roomy ? 0.7 : 0.5;
    if (tall || c.has4wd) roadsReason = { key: "village" };
  } else if (a.roads === "hill") {
    const strong = c.maxCc === null || c.maxCc >= 1300 || c.fuels.includes("hybrid") || isElectric(c);
    roads = (tall || c.has4wd ? 1 : 0.6) * (strong ? 1 : 0.6);
    if ((tall || c.has4wd) && strong) roadsReason = { key: c.has4wd ? "hill4wd" : "hill" };
  }
  parts.push({ key: "roads", value: roads, weight: w.roads, reason: roadsReason });

  // What matters most
  const brand = c.brand.toLowerCase();
  const inList = (list: string[]) => list.some((b) => b.toLowerCase() === brand);
  let priority = 0.5;
  let priorityReason: Reason | undefined;
  switch (a.priority) {
    case "fuel":
      priority = economy;
      if (economy >= 0.6) priorityReason = econReason ?? { key: "economyGood" };
      break;
    case "comfort":
      priority = c.bodyType === "sedan" || c.bodyType === "suv" || c.bodyType === "minivan" ? (c.maxCc !== null && c.maxCc >= 1500 ? 1 : 0.8) : 0.5;
      if (priority >= 0.8) priorityReason = { key: "comfort" };
      break;
    case "space":
      priority = (c.seatsMax ?? 0) >= 7 || roomy || c.bodyType === "suv" ? 1 : 0.4;
      if (priority === 1) priorityReason = { key: "space" };
      break;
    case "maintenance":
      priority = inList(s.lowMaintenanceBrands) ? 1 : 0.4;
      if (priority === 1) priorityReason = { key: "maintenance", values: { brand: c.brand } };
      break;
    case "resale":
      priority = inList(s.strongResaleBrands) ? 1 : 0.4;
      if (priority === 1) priorityReason = { key: "resale", values: { brand: c.brand } };
      break;
  }
  parts.push({ key: "priority", value: priority, weight: w.priority, reason: priorityReason });

  const totalWeight = parts.reduce((n, p) => n + p.weight, 0) || 1;
  const score = Math.round((parts.reduce((n, p) => n + p.value * p.weight, 0) / totalWeight) * 100);
  // Reasons from the parts that count most, best first; the "what matters most" reason leads
  const reasons = parts
    .filter((p) => p.reason && p.value >= 0.6)
    .sort((x, y) => Number(y.key === "priority") - Number(x.key === "priority") || y.value * y.weight - x.value * x.weight)
    .map((p) => p.reason!)
    .filter((r, i, all) => all.findIndex((o) => o.key === r.key) === i)
    .slice(0, 3);
  return { candidate: c, score, reasons };
}

/**
 * The best matches. A chosen fuel and body type are filters; only when no
 * vehicle passes them is everything scored instead. One generation per model
 * (the best one), newer generations first when scores tie.
 */
export function findMatches(candidates: FinderCandidate[], a: Answers, s: FinderSettings, limit = 3): FinderMatch[] {
  const strict = candidates.filter((c) => fuelMatches(c, a.fuel) && bodyMatches(c, a.body));
  const pool = strict.length > 0 ? strict : candidates;
  const best = new Map<string, FinderMatch>();
  for (const c of pool) {
    const m = scoreCandidate(c, a, s);
    const cur = best.get(c.modelSlug);
    if (!cur || m.score > cur.score || (m.score === cur.score && (c.start ?? 0) > (cur.candidate.start ?? 0))) best.set(c.modelSlug, m);
  }
  return [...best.values()].sort((x, y) => y.score - x.score || (y.candidate.start ?? 0) - (x.candidate.start ?? 0)).slice(0, limit);
}

/** Our stock that matches a model: same brand, and the model name starts the vehicle's model ("Vezel Z Hybrid"). */
export function stockMatches<V extends { brand: string; model: string; sold: boolean }>(vehicles: V[], c: Pick<FinderCandidate, "brand" | "model">, limit = 3): V[] {
  const brand = c.brand.toLowerCase();
  const model = c.model.toLowerCase();
  return vehicles
    .filter((v) => !v.sold && v.brand.toLowerCase() === brand && (v.model.toLowerCase() === model || v.model.toLowerCase().startsWith(`${model} `)))
    .slice(0, limit);
}
