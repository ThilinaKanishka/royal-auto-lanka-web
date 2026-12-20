/**
 * Vehicle Assistant: question parser. Rules and search only (no AI).
 *
 * `parseQuestion()` is pure: it gets the catalog (models, generations, grade
 * names, feature names) and returns what the visitor asked about. The server
 * loads the catalog from the database; the tests build it from the spec files.
 */
import { parseChassis } from "../tools";
import {
  COMMON_WORD_MODELS,
  EXAMPLE_QUESTIONS,
  FAQ_INTENTS,
  FEATURE_GROUPS,
  FEATURE_WORDS,
  FRIENDLY_WORDS,
  INTENT_WORDS,
  MODEL_WORDS,
  POPULAR_MODELS,
  SPEC_INTENTS,
  STOP_WORDS,
  WHICH_GRADES_WORDS,
  type Intent,
} from "./synonyms";
import { readInventoryQuery, type InventoryQuery } from "./inventory";
import { classify, trainClassifier, type IntentModel, type Ranked } from "./classifier";
import { buildNameIndex, findLatinName, findScriptName, NAME_SPELLINGS, type NameIndex } from "./names";
import { detectLanguage, fuzzyEqual, hasSinhala, hasTamil, normalize, squash, tokenize, type Lang } from "./text";

export { EXAMPLE_QUESTIONS };
export type { Intent, InventoryQuery, IntentModel, Lang };

// ---------------------------------------------------------------------------
// Catalog (what the parser knows about)
// ---------------------------------------------------------------------------

export type CatGrade = { slug: string; name: string };
export type CatGeneration = {
  id: string;
  slug: string;
  code: string;
  chassisCodes: string[];
  localName: string | null;
  start: number | null;
  end: number | null;
  /** sedan, hatchback, suv, van ... (from the spec data), used to filter our stock by body type */
  bodyType?: string | null;
  grades: CatGrade[];
};
/** `generations` newest first. */
export type CatModel = { slug: string; name: string; brand: string; brandSlug: string; generations: CatGeneration[] };
export type CatFeature = { key: string; label: { en: string; si?: string; ta?: string } };
export type Catalog = { models: CatModel[]; features: CatFeature[] };

/** Words added by the admin (Admin → Assistant → Synonyms). */
export type ExtraWord = { kind: "intent" | "feature" | "model"; target: string; word: string };
/** An admin FAQ entry: keywords (any language) that point to its answer. */
export type FaqKeywords = { id: string; keywords: string[] };

/** What the chat remembers from the last answer (kept in the browser). */
export type ChatContext = { modelSlug?: string; generationId?: string; gradeSlugs?: string[]; intent?: Intent; features?: string[] };
/** A choice the visitor clicked after "Did you mean …?" (a model, a generation, or what they meant to ask). */
export type ChatPick = { modelSlug?: string; generationId?: string; intent?: Intent };

/** How the intent was found: rules, the classifier, the last answer (follow-up), asked back, or not at all. */
export type UnderstoodBy = "rules" | "classifier" | "context" | "ask" | "none";

export type Target = {
  model: CatModel;
  /** the chosen generation, or null when it is not clear (see `options`) */
  generation: CatGeneration | null;
  /** generations to ask about when `generation` is null */
  options: CatGeneration[];
  /** grades named in the question (exact) */
  grades: CatGrade[];
  /** grades narrowed by engine size ("1.3") when no exact grade was named */
  gradeFilter: CatGrade[];
  /** the year did not match any generation */
  yearMismatch?: boolean;
};

export type Parsed = {
  text: string;
  lang: Lang;
  singlish: boolean;
  intent: Intent | "faq" | null;
  /** feature keys asked about */
  features: string[];
  /** "which grades have …" */
  whichGrades: boolean;
  targets: Target[];
  /** a name matched several models equally ("Did you mean …?") */
  modelChoices: CatModel[];
  brand: string | null;
  year: number | null;
  cc: string | null;
  chassis: { code: string; serial: string; input: string } | null;
  faqId: string | null;
  /** "what vehicles do you have" / "brand new": the filters in the question */
  inventory: InventoryQuery | null;
  usedContext: boolean;
  /** for the admin log: did the parser understand anything */
  understood: boolean;
  /** rules and classifier both unsure: the likely intents to ask about ("Did you mean the price or the fuel economy?") */
  intentOptions: Intent[];
  understoodBy: UnderstoodBy;
  /** how sure (0 to 1): 1 for clear rules, the classifier's score otherwise */
  confidence: number;
  /** the question's words without vehicle names, chassis numbers, years and friendly words (what the classifier reads) */
  classifierTokens: string[];
  /** the classifier's top intents, for the admin log and tests */
  classifierRanked: Ranked[];
};

// ---------------------------------------------------------------------------
// Index (built once per catalog)
// ---------------------------------------------------------------------------

type EntryKind = "intent" | "feature" | "model" | "brand";
type Entry = { kind: EntryKind; target: string; tokens: string[]; weight: number; strength: number; fuzzy: boolean };
type ScriptEntry = { kind: EntryKind; target: string; text: string; weight: number; strength: number };

type Index = {
  byFirst: Map<string, Entry[]>;
  single: Entry[]; // single-token latin entries that may be typed with mistakes
  script: ScriptEntry[];
  codes: Map<string, { model: string; gen: string }[]>;
  codeList: string[];
  models: Map<string, CatModel>;
  gens: Map<string, { model: CatModel; gen: CatGeneration }>;
  featureKeys: Set<string>;
  whichGrades: { latin: string[][]; script: string[] };
  /** names with mistakes and in other scripts */
  names: NameIndex;
};

const cache = new WeakMap<Catalog, Map<string, Index>>();

const isScript = (w: string) => hasSinhala(w) || hasTamil(w);
const words = (w: string) => tokenize(normalize(w));
const isCodeLike = (s: string) => /^[a-z]{1,6}\d{1,4}[a-z]{0,3}$/.test(s);

function buildIndex(catalog: Catalog, extra: ExtraWord[]): Index {
  const byFirst = new Map<string, Entry[]>();
  const single: Entry[] = [];
  const script: ScriptEntry[] = [];
  const add = (kind: EntryKind, target: string, word: string, weight = 1, strength = 1, fuzzy = true) => {
    const n = normalize(word);
    if (!n) return;
    if (isScript(n)) {
      script.push({ kind, target, text: n, weight, strength });
      return;
    }
    const tokens = tokenize(n);
    if (!tokens.length) return;
    const e: Entry = { kind, target, tokens, weight, strength, fuzzy };
    const list = byFirst.get(tokens[0]) ?? [];
    list.push(e);
    byFirst.set(tokens[0], list);
    if (fuzzy && tokens.length === 1 && tokens[0].length >= 4 && !/\d/.test(tokens[0])) single.push(e);
  };

  for (const [intent, list] of Object.entries(INTENT_WORDS)) {
    for (const w of list.words) add("intent", intent, w, 1);
    for (const w of list.weak ?? []) add("intent", intent, w, 0.4);
  }
  for (const [key, list] of Object.entries(FEATURE_WORDS)) for (const w of list) add("feature", key, w);
  const featureKeys = new Set<string>(Object.keys(FEATURE_GROUPS));
  for (const f of catalog.features) {
    featureKeys.add(f.key);
    for (const l of [f.label.en, f.label.si, f.label.ta]) if (l) add("feature", f.key, l.replace(/\(.*?\)/g, ""));
  }

  const models = new Map<string, CatModel>();
  const gens = new Map<string, { model: CatModel; gen: CatGeneration }>();
  const codes = new Map<string, { model: string; gen: string }[]>();
  const addCode = (code: string, model: string, gen: string) => {
    const c = squash(code);
    if (!isCodeLike(c)) return;
    const list = codes.get(c) ?? [];
    if (!list.some((x) => x.gen === gen)) list.push({ model, gen });
    codes.set(c, list);
  };
  const brands = new Set<string>();
  const nameSet = new Map<string, string>(); // normalised model name → slug
  for (const m of catalog.models) {
    models.set(m.slug, m);
    nameSet.set(normalize(m.name), m.slug);
    brands.add(m.brand);
    for (const g of m.generations) {
      gens.set(g.id, { model: m, gen: g });
      for (const c of g.chassisCodes) addCode(c, m.slug, g.id);
      addCode(g.code, m.slug, g.id);
      if (g.localName) addCode(g.localName, m.slug, g.id);
    }
  }
  for (const b of brands) add("brand", b, b, 1, 1, true);
  for (const m of catalog.models) {
    const name = normalize(m.name);
    const common = COMMON_WORD_MODELS.has(name);
    add("model", m.slug, name, 1, 3, !common && name.length >= 4);
    add("model", m.slug, `${m.brand} ${m.name}`, 1, 3, false);
    const joined = name.replace(/[\s-]+/g, "");
    if (joined !== name) add("model", m.slug, joined, 1, 2, true);
    // "Corolla Axio" is also "Axio"; "Land Cruiser Prado" is also "Prado"
    const t = tokenize(name);
    for (let i = 1; i < t.length; i++) {
      if (nameSet.has(t.slice(0, i).join(" "))) {
        const rest = t.slice(i).join(" ");
        if (!STOP_WORDS.has(rest)) add("model", m.slug, rest, 1, 1, rest.length >= 4);
      }
    }
    for (const w of MODEL_WORDS[m.slug] ?? []) add("model", m.slug, w, 1, 2, true);
    for (const w of NAME_SPELLINGS[m.slug] ?? []) add("model", m.slug, w, 1, 2, false);
  }
  // Name index for close spellings: every name of a model (not those that are common words)
  const nameList: [string, string][] = [];
  for (const m of catalog.models) {
    const name = normalize(m.name);
    if (COMMON_WORD_MODELS.has(name)) continue;
    nameList.push([m.slug, name], [m.slug, `${m.brand} ${m.name}`]);
    const t = tokenize(name);
    for (let i = 1; i < t.length; i++) if (nameSet.has(t.slice(0, i).join(" "))) nameList.push([m.slug, t.slice(i).join(" ")]);
    for (const w of [...(MODEL_WORDS[m.slug] ?? []), ...(NAME_SPELLINGS[m.slug] ?? [])]) nameList.push([m.slug, normalize(w)]);
    for (const g of m.generations) if (g.localName) nameList.push([m.slug, g.localName]);
  }
  for (const e of extra) if (e.kind === "model" && models.has(e.target)) nameList.push([e.target, normalize(e.word)]);
  for (const e of extra) {
    if (e.kind === "model" && models.has(e.target)) add("model", e.target, e.word, 1, 2, true);
    else if (e.kind === "feature") add("feature", e.target, e.word);
    else if (e.kind === "intent" && e.target in INTENT_WORDS) add("intent", e.target, e.word);
  }
  // Longest phrases first
  for (const list of byFirst.values()) list.sort((a, b) => b.tokens.length - a.tokens.length || b.strength - a.strength);
  script.sort((a, b) => b.text.length - a.text.length);

  const wg = WHICH_GRADES_WORDS.map(normalize);
  return {
    byFirst,
    single,
    script,
    codes,
    codeList: [...codes.keys()],
    models,
    gens,
    featureKeys,
    whichGrades: { latin: wg.filter((w) => !isScript(w)).map(tokenize), script: wg.filter(isScript) },
    names: buildNameIndex(nameList.filter(([, n]) => !/\d/.test(n))),
  };
}

function getIndex(catalog: Catalog, extra: ExtraWord[]): Index {
  const key = extra.map((e) => `${e.kind}:${e.target}:${e.word}`).join("|");
  let m = cache.get(catalog);
  if (!m) cache.set(catalog, (m = new Map()));
  let idx = m.get(key);
  if (!idx) {
    if (m.size > 8) m.clear();
    idx = buildIndex(catalog, extra);
    m.set(key, idx);
  }
  return idx;
}

// ---------------------------------------------------------------------------
// Matching
// ---------------------------------------------------------------------------

type Hit = { kind: EntryKind; target: string; weight: number; strength: number; pos: number; len: number; fuzzy: boolean; text?: string };

/** Exact phrase matches (longest first), then single words with small spelling mistakes. */
function matchLatin(tokens: string[], used: boolean[], idx: Index): Hit[] {
  const hits: Hit[] = [];
  // Pass 1: exact
  for (let i = 0; i < tokens.length; i++) {
    if (used[i]) continue;
    const list = idx.byFirst.get(tokens[i]);
    if (!list) continue;
    let best: Entry[] = [];
    let bestLen = 0;
    for (const e of list) {
      const n = e.tokens.length;
      if (n < bestLen) break;
      if (i + n > tokens.length) continue;
      let ok = true;
      for (let k = 0; k < n; k++) if (used[i + k] || tokens[i + k] !== e.tokens[k]) ok = false;
      if (!ok) continue;
      // a single stop word only counts as an intent/feature word, never as a model or brand
      if (n === 1 && (e.kind === "model" || e.kind === "brand") && STOP_WORDS.has(tokens[i])) continue;
      bestLen = n;
      best.push(e);
    }
    if (!best.length) continue;
    // keep the strongest of each kind (e.g. "latio" is the Latio model, not Tiida Latio)
    const top = Math.max(...best.filter((e) => e.kind === "model").map((e) => e.strength), 0);
    best = best.filter((e) => e.kind !== "model" || e.strength === top);
    for (let k = 0; k < bestLen; k++) used[i + k] = true;
    for (const e of best) hits.push({ kind: e.kind, target: e.target, weight: e.weight, strength: e.strength, pos: i, len: bestLen, fuzzy: false });
    i += bestLen - 1;
  }
  // Pass 2: names that sound alike or are very close ("alyon", "lief", "aksio", "land cruser"), longest phrase first
  const free = (i: number) => !used[i] && !STOP_WORDS.has(tokens[i]) && /^[a-z][a-z-]*$/.test(tokens[i]);
  for (const n of [3, 2, 1]) {
    for (let i = 0; i + n <= tokens.length; i++) {
      let ok = true;
      for (let k = 0; k < n; k++) if (!free(i + k)) ok = false;
      if (!ok) continue;
      const phrase = tokens.slice(i, i + n).join(" ");
      if (phrase.replace(/[\s-]/g, "").length < 4) continue;
      // a misspelt question word ("tyer", "prise") is left for pass 3
      if (n === 1 && idx.single.some((e) => e.kind === "intent" || e.kind === "feature" ? fuzzyEqual(phrase, e.tokens[0]) : false)) continue;
      const found = findLatinName(idx.names, phrase, n === 1 ? 0.75 : 0.72);
      if (!found.models.length || found.models.length > 3) continue;
      for (let k = 0; k < n; k++) used[i + k] = true;
      for (const m of found.models) hits.push({ kind: "model", target: m, weight: 1, strength: 2, pos: i, len: n, fuzzy: found.score < 1 });
      i += n - 1;
    }
  }
  // Pass 3: small spelling mistakes in single words
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    if (used[i] || w.length < 4 || STOP_WORDS.has(w) || /^\d/.test(w)) continue;
    const found = idx.single.filter((e) => fuzzyEqual(w, e.tokens[0]));
    if (!found.length) continue;
    // prefer the closest word kind: models and features over intents only when equally close
    used[i] = true;
    const top = Math.max(...found.filter((e) => e.kind === "model").map((e) => e.strength), 0);
    for (const e of found)
      if (e.kind !== "model" || e.strength === top) hits.push({ kind: e.kind, target: e.target, weight: e.weight * 0.9, strength: e.strength, pos: i, len: 1, fuzzy: true });
  }
  return hits;
}

/** Sinhala / Tamil phrases are found anywhere in the text (word endings vary). */
function matchScript(norm: string, idx: Index): Hit[] {
  if (!isScript(norm)) return [];
  let rest = norm;
  const hits: Hit[] = [];
  for (const e of idx.script) {
    const at = rest.indexOf(e.text);
    if (at < 0) continue;
    rest = rest.slice(0, at) + " ".repeat(e.text.length) + rest.slice(at + e.text.length);
    hits.push({ kind: e.kind, target: e.target, weight: e.weight, strength: e.strength, pos: 1000 + at, len: 0, fuzzy: false, text: e.text });
  }
  // Names spelt another way ("ප්‍රියුස්", "ඇක්ෂියෝ", "ஆக்சியோ"): words left over
  if (!hits.some((h) => h.kind === "model")) {
    for (const m of rest.matchAll(/[\u0D80-\u0DFF\u0B80-\u0BFF\u200C\u200D]+/g)) {
      const found = findScriptName(idx.names, m[0]);
      if (!found.length || found.length > 3) continue;
      for (const model of found) hits.push({ kind: "model", target: model, weight: 1, strength: 2, pos: 1000 + m.index!, len: 0, fuzzy: true, text: m[0] });
    }
  }
  return hits;
}

type CodeHit = { pos: number; len: number; gens: { model: string; gen: string }[] };

/** Chassis codes, generation codes and Sri Lankan names (NZE141, KSP130, FB15, "nze 141", "kdh201"). */
function matchCodes(tokens: string[], used: boolean[], idx: Index): CodeHit[] {
  const hits: CodeHit[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (used[i]) continue;
    let tok = tokens[i];
    let span = 1;
    if (/^[a-z]{1,5}$/.test(tok) && i + 1 < tokens.length && !used[i + 1] && /^\d{1,4}[a-z]{0,2}$/.test(tokens[i + 1])) {
      const joined = tok + tokens[i + 1];
      if (idx.codes.has(joined) || (joined.length >= 5 && idx.codeList.some((c) => c.startsWith(joined)))) {
        tok = joined;
        span = 2;
      }
    }
    if (!isCodeLike(tok) || !/\d/.test(tok)) continue;
    let gens = idx.codes.get(tok);
    if (!gens && tok.length >= 5) {
      const list = idx.codeList.filter((c) => c.startsWith(tok) && c.length - tok.length <= 2);
      if (list.length) gens = list.flatMap((c) => idx.codes.get(c)!);
    }
    if (!gens?.length) continue;
    for (let k = 0; k < span; k++) used[i + k] = true;
    hits.push({ pos: i, len: span, gens });
    i += span - 1;
  }
  return hits;
}

/** A chassis (frame) number with its serial: "NZE141-6012345", "ksp130 2012345". */
function findChassisNumber(tokens: string[], used: boolean[]): Parsed["chassis"] {
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    let input: string | null = null;
    let span = 1;
    if (/^[a-z]{1,5}\d{1,4}[a-z]?$/.test(t) && /^\d{5,8}$/.test(tokens[i + 1] ?? "")) {
      input = `${t}-${tokens[i + 1]}`;
      span = 2;
    } else if (/^[a-z]{1,5}\d{2,4}[a-z]?\d{6,7}$/.test(t)) input = t;
    if (!input) continue;
    const p = parseChassis(input);
    if (!p) continue;
    for (let k = 0; k < span; k++) used[i + k] = true;
    // an emissions prefix ("dba") before it is part of the number too
    if (i > 0 && /^[a-z]{2,3}$/.test(tokens[i - 1])) used[i - 1] = true;
    return { code: p.code, serial: p.serialText, input: input.toUpperCase() };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Grades
// ---------------------------------------------------------------------------

function gradeTokens(name: string) {
  const main = name.replace(/\(.*?\)/g, " ");
  const extras = (name.match(/\((.*?)\)/g) ?? []).join(" ");
  return { main: words(main), extras: words(extras) };
}

/**
 * Grades named in the question. A grade matches when every word of its name
 * (outside brackets) is in the question; the longest name wins ("A15 G
 * Package" over "A15"). Single letters count only in capitals or next to
 * another word of the name, so "a" in "a car" is not grade "A".
 */
function matchGrades(gen: CatGeneration, q: string[], upper: Set<string>, cc: string | null): { exact: CatGrade[]; filter: CatGrade[] } {
  const qs = new Set(q);
  let best: CatGrade[] = [];
  let bestScore = 0;
  for (const g of gen.grades) {
    const { main, extras } = gradeTokens(g.name);
    if (!main.length) continue;
    const singles = main.filter((t) => t.length === 1 && !/\d/.test(t));
    const all = main.every((t) => qs.has(t));
    if (!all) continue;
    if (main.length === singles.length && !singles.every((s) => upper.has(s))) continue;
    if (main.length === 1 && /^\d\.\d$/.test(main[0])) continue; // "1.3" alone is an engine size, not a grade
    const score = main.length * 10 + extras.filter((t) => qs.has(t)).length;
    if (score > bestScore) {
      best = [g];
      bestScore = score;
    } else if (score === bestScore) best.push(g);
  }
  // Same name words but different brackets: keep only those whose bracket words also match, if any do
  const filter = cc ? gen.grades.filter((g) => words(g.name).includes(cc)) : [];
  return { exact: best, filter: best.length ? [] : filter };
}

// ---------------------------------------------------------------------------
// The parser
// ---------------------------------------------------------------------------

export type ParseOptions = {
  siteLocale?: Lang;
  context?: ChatContext | null;
  pick?: ChatPick | null;
  extraWords?: ExtraWord[];
  faqs?: FaqKeywords[];
  /** the trained intent classifier (see buildIntentModel); without it only the rules are used */
  classifier?: IntentModel | null;
};

/** Classifier thresholds: sure enough to answer, and enough to ask back with options. */
export const CLASSIFIER_SURE = 0.42;
export const CLASSIFIER_MARGIN = 0.06;
export const CLASSIFIER_ASK = 0.3;
/** General questions (no vehicle needed). */
const GENERAL: readonly Intent[] = [...FAQ_INTENTS, "greeting", "thanks", "brand_new"];

export function parseQuestion(text: string, catalog: Catalog, opts: ParseOptions = {}): Parsed {
  const raw = String(text ?? "").slice(0, 300);
  const idx = getIndex(catalog, opts.extraWords ?? []);
  const norm = normalize(raw);
  const tokens = tokenize(norm);
  // "machan", "aiya", "bn" are skipped when matching (they still show the question is Singlish)
  const used = tokens.map((t) => FRIENDLY_WORDS.has(t));
  const { lang, singlish } = detectLanguage(norm, tokens, opts.siteLocale ?? "en");
  const upper = new Set((raw.normalize("NFKC").match(/(?<![A-Za-z])[A-Z](?![A-Za-z])/g) ?? []).map((s) => s.toLowerCase()));

  // Numbers first: chassis number, year, engine size
  const chassis = findChassisNumber(tokens, used);
  let year: number | null = null;
  let cc: string | null = null;
  tokens.forEach((t, i) => {
    if (used[i]) return;
    if (/^(19[6-9]\d|20[0-3]\d)$/.test(t)) {
      year = Number(t);
      used[i] = true;
    }
    const m = t.match(/^(\d)\.(\d)l?$/) ?? t.match(/^(\d)(\d)\d\dcc$/) ?? (tokens[i + 1] === "cc" ? t.match(/^(\d)(\d)\d\d$/) : null);
    if (m && !cc) cc = `${m[1]}.${m[2]}`;
  });
  if (cc) tokens.forEach((t, i) => (/^\d\d\d\dcc$/.test(t) || (/^\d\d\d\d$/.test(t) && tokens[i + 1] === "cc")) && (tokens[i] = cc!));

  const nameUsed = [...used]; // tokens that name the vehicle (not intent words): grades are looked for in the rest
  const hits = [...matchLatin(tokens, used, idx), ...matchScript(norm, idx)];
  const codeHits = matchCodes(tokens, used, idx);
  const scriptNames = hits.filter((h) => (h.kind === "model" || h.kind === "brand") && h.text).map((h) => h.text!);
  for (const h of [...hits.filter((x) => x.kind === "model" || x.kind === "brand"), ...codeHits])
    for (let k = 0; k < h.len; k++) nameUsed[h.pos + k] = true;

  // Intents
  const scores = new Map<Intent, number>();
  const weak = new Map<Intent, number>();
  for (const h of hits.filter((x) => x.kind === "intent")) {
    const map = h.weight < 1 ? weak : scores;
    map.set(h.target as Intent, (map.get(h.target as Intent) ?? 0) + h.weight);
  }
  if (!scores.size) for (const [k, v] of weak) scores.set(k, v);

  // Features (a group stands for several keys)
  const features: string[] = [];
  for (const h of hits.filter((x) => x.kind === "feature")) {
    for (const k of FEATURE_GROUPS[h.target] ?? [h.target]) if (!features.includes(k)) features.push(k);
  }
  const brandHits = [...new Set(hits.filter((h) => h.kind === "brand").map((h) => h.target))];
  const brand = brandHits.length === 1 ? brandHits[0] : null;

  // Model slots: each place in the question that names a model (maybe several equally)
  type Slot = { pos: number; models: string[]; gens?: string[] };
  const slots: Slot[] = [];
  // "land cruser" + "prado" next to each other: one Land Cruiser Prado, not two vehicles
  const modelHits = hits.filter((x) => x.kind === "model" && x.pos < 1000);
  const joinedHits = new Set<Hit>();
  for (const a of modelHits) {
    const b = modelHits.find((x) => x.pos === a.pos + a.len && x !== a && !joinedHits.has(x));
    if (!b || joinedHits.has(a)) continue;
    if (normalize(idx.models.get(b.target)!.name).startsWith(`${normalize(idx.models.get(a.target)!.name)} `)) {
      b.pos = a.pos;
      b.len += a.len;
      joinedHits.add(a);
    }
  }
  const byPos = new Map<number, Hit[]>();
  for (const h of hits.filter((x) => x.kind === "model" && !joinedHits.has(x))) byPos.set(h.pos, [...(byPos.get(h.pos) ?? []), h]);
  for (const [pos, list] of byPos) {
    let models = [...new Set(list.map((h) => h.target))];
    if (brand) {
      const same = models.filter((s) => idx.models.get(s)?.brand === brand);
      if (same.length) models = same;
    }
    models = models.filter((s) => {
      const m = idx.models.get(s)!;
      return !COMMON_WORD_MODELS.has(normalize(m.name)) || brand === m.brand;
    });
    if (models.length > 1) {
      const pop = models.filter((s) => POPULAR_MODELS.includes(s));
      if (pop.length === 1 && list.every((h) => h.fuzzy)) models = pop;
    }
    if (models.length) slots.push({ pos, models });
  }
  for (const c of codeHits) {
    let models = [...new Set(c.gens.map((g) => g.model))];
    if (brand) models = models.filter((s) => idx.models.get(s)?.brand === brand);
    // a code shared by a popular model and a rare twin (KDH201: Hiace and Regius Ace) means the popular one
    const pop = models.filter((s) => POPULAR_MODELS.includes(s));
    if (models.length > 1 && pop.length === 1) models = pop;
    if (models.length) slots.push({ pos: c.pos, models, gens: c.gens.filter((g) => models.includes(g.model)).map((g) => g.gen) });
  }
  slots.sort((a, b) => a.pos - b.pos);

  // Merge slots: a code slot that agrees with a name slot narrows it
  const named = slots.filter((s) => !s.gens);
  const coded = slots.filter((s) => s.gens);
  const merged: Slot[] = [...named.map((s) => ({ ...s }))];
  for (const c of coded) {
    const into = merged.find((s) => s.models.some((m) => c.models.includes(m)));
    if (into) {
      into.models = into.models.filter((m) => c.models.includes(m));
      into.gens = [...(into.gens ?? []), ...c.gens!.filter((g) => into.models.includes(idx.gens.get(g)!.model.slug))];
    } else merged.push({ ...c });
  }
  // Two slots naming the same single model are one target
  const finalSlots: Slot[] = [];
  for (const s of merged) {
    const same = finalSlots.find((f) => f.models.length === 1 && s.models.length === 1 && f.models[0] === s.models[0]);
    if (same) same.gens = same.gens || s.gens ? [...(same.gens ?? []), ...(s.gens ?? [])] : undefined;
    else finalSlots.push(s);
  }

  // Letters of a chassis code narrow a named model ("Hiace KDH" → the KDH201 generation)
  tokens.forEach((t, i) => {
    if (used[i] || !/^[a-z]{3,4}$/.test(t) || STOP_WORDS.has(t)) return;
    for (const s of finalSlots) {
      if (s.models.length !== 1) continue;
      const m = idx.models.get(s.models[0])!;
      const gs = m.generations.filter((g) => g.chassisCodes.some((c) => new RegExp(`^${t}\\d`, "i").test(c)) && (!s.gens || s.gens.includes(g.id)));
      if (gs.length && gs.length < m.generations.length) {
        s.gens = gs.map((g) => g.id);
        used[i] = nameUsed[i] = true;
      }
    }
  });

  const remaining = tokens.filter((_, i) => !nameUsed[i]);
  finalSlots.sort((a, b) => a.pos - b.pos);
  const ctx = opts.context ?? null;
  const pick = opts.pick ?? null;

  let modelChoices: CatModel[] = [];
  const targets: Target[] = [];
  const resolve = (model: CatModel, genIds?: string[]): Target => {
    let pool = model.generations;
    let generation: CatGeneration | null = null;
    let yearMismatch = false;
    if (genIds?.length) pool = pool.filter((g) => genIds.includes(g.id));
    if (pick?.generationId && pool.some((g) => g.id === pick.generationId)) pool = pool.filter((g) => g.id === pick.generationId);
    if (pool.length > 1 && year) {
      const inYear = pool.filter((g) => (g.start ?? 0) <= year! && year! <= (g.end ?? 9999));
      if (inYear.length) pool = [inYear.sort((a, b) => (b.start ?? 0) - (a.start ?? 0))[0]];
      else yearMismatch = true;
    }
    if (pool.length > 1) {
      const withGrade = pool.filter((g) => matchGrades(g, remaining, upper, cc).exact.length);
      if (withGrade.length === 1) pool = withGrade;
    }
    if (pool.length > 1 && ctx?.modelSlug === model.slug && ctx.generationId && pool.some((g) => g.id === ctx.generationId))
      pool = pool.filter((g) => g.id === ctx.generationId);
    if (pool.length === 1) generation = pool[0];
    const gm = generation ? matchGrades(generation, remaining, upper, cc) : { exact: [], filter: [] };
    return { model, generation, options: generation ? [] : pool.slice(0, 6), grades: gm.exact, gradeFilter: gm.filter, yearMismatch };
  };

  if (pick?.modelSlug && idx.models.has(pick.modelSlug) && finalSlots.some((s) => s.models.includes(pick.modelSlug!))) {
    const s = finalSlots.find((x) => x.models.includes(pick.modelSlug!))!;
    s.models = [pick.modelSlug];
  }
  for (const s of finalSlots) {
    if (s.models.length === 1) targets.push(resolve(idx.models.get(s.models[0])!, s.gens));
    else if (!modelChoices.length) modelChoices = s.models.map((m) => idx.models.get(m)!).slice(0, 6);
  }
  if (pick?.generationId && !targets.length && !modelChoices.length) {
    const g = idx.gens.get(pick.generationId);
    if (g) targets.push(resolve(g.model, [g.gen.id]));
  }

  // FAQ written by the admin (keywords in any language)
  let faqId: string | null = null;
  if (opts.faqs?.length) {
    let best = 0;
    for (const f of opts.faqs) {
      let score = 0;
      for (const k of f.keywords) {
        const kn = normalize(k);
        if (!kn) continue;
        if (isScript(kn) ? norm.includes(kn) : ` ${norm} `.includes(` ${kn} `)) score += tokenize(kn).length;
      }
      if (score > best) {
        best = score;
        faqId = f.id;
      }
    }
  }

  const whichGrades =
    idx.whichGrades.latin.some((p) => ` ${norm} `.includes(` ${p.join(" ")} `)) || idx.whichGrades.script.some((p) => norm.includes(p));

  // --- Decide the intent -----------------------------------------------------
  const top = (pool: readonly Intent[]) => {
    let best: Intent | null = null;
    let score = 0;
    for (const [k, v] of scores) if (pool.includes(k) && v > score) [best, score] = [k, v];
    return best;
  };
  let intent: Parsed["intent"] = null;
  let usedContext = false;
  const specTop = top(SPEC_INTENTS.filter((i) => i !== "overview"));
  const faqTop = top(FAQ_INTENTS);

  // "What vehicles do you have?" / "brand new": only when no model is named
  const noModel = !targets.length && !modelChoices.length && !chassis;
  const inv = readInventoryQuery(raw, brand);
  const stockAsked = scores.has("stock") || weak.has("stock");
  const faqAsked = Boolean(faqTop && (scores.get(faqTop) ?? 0) >= 1);
  const otherSpec = specTop && specTop !== "price" ? specTop : null; // "lakhs" is a budget here, not "the price of"
  const budget = Boolean(inv.minPrice || inv.maxPrice);
  const years = Boolean(inv.yearFrom || inv.yearTo);
  const filterKinds = [inv.body, inv.fuel, budget, years, brand].filter(Boolean).length;
  const asksForList =
    noModel &&
    (scores.has("inventory") ||
      (!faqAsked &&
        Boolean(inv.noun || inv.fuel || budget || brand) &&
        (stockAsked || inv.asks || budget || years || filterKinds >= 2) &&
        !(otherSpec && !stockAsked && !inv.asks && !budget)) ||
      (!faqAsked && !otherSpec && stockAsked));

  if (chassis) intent = "chassis_year";
  else if (noModel && scores.has("brand_new")) intent = "brand_new";
  else if (asksForList) intent = "inventory";
  else if (scores.has("stock") && (targets.length || modelChoices.length || brand) && !features.length && !specTop)
    intent = "stock";
  else if (targets.length >= 2 || (targets.length === 1 && targets[0].grades.length >= 2 && scores.has("compare"))) intent = "compare";
  else if (features.length) intent = "feature";
  else if (faqTop && (scores.get(faqTop) ?? 0) >= 1 && !specTop && (faqTop !== "faq_location" || !targets.length)) intent = faqId ? "faq" : faqTop;
  else if (faqId && !targets.length && !specTop) intent = "faq";
  else if (specTop) intent = specTop;
  else if (scores.has("stock")) intent = "stock";
  else if (scores.has("compare") && targets.length) intent = "overview";
  else if (scores.has("grades")) intent = "grades";
  else if (targets.length || modelChoices.length) intent = ctx?.intent && SPEC_INTENTS.includes(ctx.intent) ? ctx.intent : "overview";
  else if (scores.has("overview")) intent = "overview";
  else if (scores.has("greeting")) intent = "greeting";
  else if (scores.has("thanks")) intent = "thanks";
  else if (faqId) intent = "faq";

  // --- How sure are the rules? Otherwise ask the classifier -----------------
  // Sure: a chassis number, two vehicles to compare, a feature, the stock list,
  // an admin FAQ, or the intent's own word typed correctly. Not sure: only a
  // misspelt or weak word, or no intent word at all (a vehicle name alone).
  const exact = new Map<Intent, number>();
  for (const h of hits) if (h.kind === "intent" && !h.fuzzy && h.weight >= 1) exact.set(h.target as Intent, (exact.get(h.target as Intent) ?? 0) + h.weight);
  const structural =
    intent === "chassis_year" || intent === "inventory" || intent === "feature" || intent === "faq" || (intent === "compare" && targets.length >= 2);
  const rulesSure = Boolean(intent && (structural || (exact.get(intent as Intent) ?? 0) >= 1));
  const softList = intent === "inventory" && !exact.has("inventory") && !exact.has("stock") && !budget && filterKinds < 2;
  const classifierTokens = tokens.filter((t, i) => !nameUsed[i] && !scriptNames.some((n) => t.includes(n) || n.includes(t)));
  let understoodBy: UnderstoodBy = intent ? "rules" : "none";
  let confidence = rulesSure ? 1 : 0;
  let intentOptions: Intent[] = [];
  let classifierRanked: Ranked[] = [];

  // What the classifier may say here: some intents need something the rules find
  const allowed = (i: Intent): Intent | null => {
    if (i === "chassis_year") return chassis ? i : null;
    if (i === "feature") return features.length ? i : null;
    if (i === "compare") return targets.length >= 2 ? i : targets.length ? "overview" : null; // "is the Vitz good?"
    if (i === "stock" && !targets.length && !modelChoices.length && !brand) return "inventory";
    if ((i === "inventory" || i === "brand_new") && (targets.length || modelChoices.length)) return "stock";
    return i;
  };

  if (pick?.intent && (INTENT_WORDS as Record<string, unknown>)[pick.intent]) {
    // the visitor clicked one of the options we asked about
    intent = allowed(pick.intent) ?? pick.intent;
    confidence = 1;
  } else if (softList && opts.classifier) {
    // "what vehicles do you have" was guessed from words like "car" + "buy" / "what": a sure classifier can
    // still say it is a general question ("will you buy my old car" = selling, "whare is your shoowroom")
    const c = classify(opts.classifier, classifierTokens);
    classifierRanked = c.ranked;
    const top = c.ranked[0];
    if (top && GENERAL.includes(top.intent) && top.score >= CLASSIFIER_SURE && c.margin >= CLASSIFIER_MARGIN) {
      intent = top.intent;
      understoodBy = "classifier";
      confidence = top.score;
    }
  } else if (!rulesSure && opts.classifier) {
    const c = classify(opts.classifier, classifierTokens);
    classifierRanked = c.ranked;
    const ranked = c.ranked
      .map((r) => ({ ...r, intent: allowed(r.intent) }))
      .filter((r): r is Ranked => r.intent !== null)
      .filter((r, k, a) => a.findIndex((x) => x.intent === r.intent) === k);
    // the classifier's first choice is not possible here (e.g. a chassis question without a number): not sure
    const top = c.ranked[0] && allowed(c.ranked[0].intent) ? ranked[0] : undefined;
    const margin = top ? top.score - (ranked[1]?.score ?? 0) : 0;
    if (top && top.score >= CLASSIFIER_SURE && margin >= CLASSIFIER_MARGIN) {
      intent = top.intent;
      understoodBy = "classifier";
      confidence = top.score;
    } else if (
      intent &&
      (scores.has(intent as Intent) || weak.has(intent as Intent)) &&
      // when the classifier is almost as sure of the rules' guess, the rules break the tie ("ඇක්වා කීයද" = the price)
      (ranked.find((r) => r.intent === intent)?.score ?? 0) < (top?.score ?? 0) - 0.05
    ) {
      // the rules guessed from a misspelt or weak word and the classifier is not sure either: ask
      const others = ranked.filter((r) => r.intent !== intent && r.score >= CLASSIFIER_ASK * 0.8).slice(0, 2);
      if (others.length) {
        intentOptions = [intent as Intent, ...others.map((r) => r.intent)];
        intent = null;
        understoodBy = "ask";
      }
      confidence = Math.max(top?.score ?? 0, 0.3);
    } else if (intent) {
      // the rules' guess stays: a vehicle name alone (its overview) or the last question's topic
      confidence = Math.max(top?.score ?? 0, 0.3);
    } else if (top && top.score >= CLASSIFIER_ASK) {
      const close = ranked.filter((r) => r.score >= Math.max(CLASSIFIER_ASK * 0.8, top.score - 0.12)).slice(0, 3);
      if (close.length >= 2) {
        intentOptions = close.map((r) => r.intent);
        understoodBy = "ask";
      } else {
        intent = top.intent;
        understoodBy = "classifier";
      }
      confidence = top.score;
    }
  }

  // Keep the features of the last answer when only the model changed ("and the Premio?")
  if (intent === "feature" && !features.length && ctx?.features?.length) features.push(...ctx.features);
  if (!features.length && intent === ctx?.intent && ctx?.features?.length && targets.length) {
    features.push(...ctx.features);
    intent = "feature";
  }

  // Follow-up: no model named, use the last one ("what about the tyre size?", "eke fuel kiyada?", "and A18?").
  // Only for questions about a spec: a general question (stock, what vehicles do you have, opening hours,
  // location, selling my car) forgets the last model.
  if (!targets.length && !modelChoices.length && ctx?.modelSlug && idx.models.has(ctx.modelSlug)) {
    const needsModel = intent && SPEC_INTENTS.includes(intent as Intent);
    const ctxGen = ctx.generationId ? idx.gens.get(ctx.generationId)?.gen : undefined;
    const gm = ctxGen ? matchGrades(ctxGen, remaining, upper, cc) : null;
    if (needsModel || (!intent && gm?.exact.length) || (!intent && year)) {
      const model = idx.models.get(ctx.modelSlug)!;
      const t = year ? resolve(model) : resolve(model, ctxGen ? [ctxGen.id] : undefined);
      if (!gm?.exact.length && !year && ctx.gradeSlugs?.length && t.generation)
        t.grades = t.generation.grades.filter((g) => ctx.gradeSlugs!.includes(g.slug));
      targets.push(t);
      usedContext = true;
      if (!intent) intent = ctx.intent ?? "overview";
      if (understoodBy === "none") understoodBy = "context";
      if (intent === "feature" && !features.length && ctx.features) features.push(...ctx.features);
    }
  }

  const understood = Boolean(intent || targets.length || modelChoices.length || intentOptions.length);
  return {
    text: raw,
    lang,
    singlish,
    intent,
    features,
    whichGrades,
    targets,
    modelChoices,
    brand,
    year,
    cc,
    chassis,
    faqId: intent === "faq" ? faqId : null,
    inventory: intent === "inventory" || intent === "brand_new" ? inv : null,
    usedContext,
    understood,
    intentOptions,
    understoodBy: intent || intentOptions.length ? understoodBy : "none",
    confidence: Math.round(confidence * 100) / 100,
    classifierTokens,
    classifierRanked,
  };
}

// ---------------------------------------------------------------------------
// Training the classifier
// ---------------------------------------------------------------------------

/**
 * Trains the intent classifier from example questions. Each example is read
 * by the parser first, so vehicle names, chassis numbers and years are removed
 * exactly as they are from a visitor's question.
 */
export function buildIntentModel(catalog: Catalog, examples: readonly { question: string; intent: string }[], extraWords: ExtraWord[] = []): IntentModel {
  const valid = [...dictionaryExamples(extraWords), ...examples].filter((e) => e.intent in INTENT_WORDS);
  // Reading an example takes about a millisecond: keep what was read, so retraining after an admin change is quick
  const extraKey = extraWords.map((e) => `${e.kind}:${e.target}:${e.word}`).join("|");
  let byExtra = tokenCache.get(catalog);
  if (!byExtra) tokenCache.set(catalog, (byExtra = new Map()));
  let seen = byExtra.get(extraKey);
  if (!seen) {
    if (byExtra.size > 4) byExtra.clear();
    byExtra.set(extraKey, (seen = new Map()));
  }
  return trainClassifier(
    valid.map((e) => {
      let tokens = seen.get(e.question);
      if (!tokens) seen.set(e.question, (tokens = parseQuestion(e.question, catalog, { extraWords }).classifierTokens));
      return { intent: e.intent as Intent, tokens };
    }),
  );
}

const tokenCache = new WeakMap<Catalog, Map<string, Map<string, string[]>>>();

/**
 * The intent words of the synonyms dictionary (and intent words the admin
 * added) as extra short examples: they give the classifier every language's
 * words for each question type, even ones no example uses yet.
 */
export function dictionaryExamples(extraWords: ExtraWord[] = []): { question: string; intent: Intent }[] {
  const out: { question: string; intent: Intent }[] = [];
  for (const [intent, list] of Object.entries(INTENT_WORDS) as [Intent, { words: string[] }][]) for (const w of list.words) out.push({ question: w, intent });
  for (const e of extraWords) if (e.kind === "intent" && e.target in INTENT_WORDS) out.push({ question: e.word, intent: e.target as Intent });
  return out;
}
