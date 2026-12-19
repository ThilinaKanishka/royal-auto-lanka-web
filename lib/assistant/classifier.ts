/**
 * Vehicle Assistant: a small intent classifier trained from our own example
 * questions (no AI model, no API, nothing downloaded).
 *
 * Text → words (vehicle names already removed by the parser) → spelling
 * normalised (Sinhala / Tamil vowel lengths and similar letters, common
 * Singlish and chat spellings, friendly filler words dropped) → features:
 * character n-grams (3 to 5 letters) of each word, plus whole words and word
 * pairs → TF-IDF vectors. A question is scored against every example (cosine
 * similarity, nearest examples) and against each intent's average vector.
 * Character n-grams make "fual", "opning" and "shoowroom" still look like
 * "fuel", "opening" and "showroom".
 *
 * Training 500 examples takes a few milliseconds; a question takes well under 1 ms.
 */
import type { Intent } from "./synonyms";
import { FRIENDLY_WORDS } from "./synonyms";

export type ClassifierExample = { tokens: string[]; intent: Intent };

type Vec = Map<number, number>;
export type IntentModel = {
  /** feature → id */
  vocab: Map<string, number>;
  idf: Float64Array;
  /** feature id → [example index, weight][] */
  postings: Map<number, [number, number][]>;
  exampleIntent: Intent[];
  intents: Intent[];
  /** feature id → [intent index, weight][] (normalised centroids) */
  centroidPostings: Map<number, [number, number][]>;
  size: number;
};

export type Ranked = { intent: Intent; score: number };
export type Classification = { intent: Intent | null; score: number; margin: number; ranked: Ranked[] };

// ---------------------------------------------------------------------------
// Normalising
// ---------------------------------------------------------------------------

/** Words that carry no meaning for the intent (friendly words, fillers, articles). */
const FILLER = new Set([
  ...FRIENDLY_WORDS,
  "please", "pls", "plz", "plez", "ane", "hari", "ithin", "itin", "ok", "okay", "ah", "ehema", "so", "just", "a", "an", "the",
  "mate", "dear", "boss", "guys", "hey", "um", "hmm", "eh", "ne", "nae", "neda", "kiyala", "one",
]);

/** Chat spellings → the usual word. */
const SHORT: Record<string, string> = {
  u: "you", ur: "your", r: "are", y: "why", wat: "what", wht: "what", wot: "what", whr: "where", wer: "where", tym: "time",
  hw: "how", abt: "about", thx: "thanks", thnx: "thanks", tnx: "thanks", thanx: "thanks", tq: "thanks", ty: "thanks",
  hrs: "hours", hr: "hour", no: "number", num: "number", nmbr: "number", nbr: "number", addr: "address", wanna: "want",
  gonna: "going", gimme: "give", pic: "photo", pics: "photos", km: "kilometer", kms: "kilometer", ltr: "liter", l: "liter",
  ac: "aircon", hp: "horsepower", cc: "cc", tel: "phone", mob: "mobile", msg: "message", vehicels: "vehicles",
};

const SINHALA_MAP: Record<string, string> = {
  "ී": "ි", "ූ": "ු", "ේ": "ෙ", "ෝ": "ො", "ෑ": "ැ", "ෲ": "ෘ", "ඊ": "ඉ", "ඌ": "උ", "ඒ": "එ", "ඕ": "ඔ", "ආ": "අ", "ඈ": "ඇ",
  "ඛ": "ක", "ඝ": "ග", "ඡ": "ච", "ඣ": "ජ", "ඨ": "ට", "ඪ": "ඩ", "ථ": "ත", "ධ": "ද", "ඵ": "ප", "භ": "බ", "ළ": "ල", "ණ": "න",
  "ශ": "ස", "ෂ": "ස", "ඟ": "ග", "ඬ": "ඩ", "ඳ": "ද", "ඹ": "බ", "ෆ": "ප",
};
const TAMIL_MAP: Record<string, string> = {
  "ீ": "ி", "ூ": "ு", "ே": "ெ", "ோ": "ொ", "ஈ": "இ", "ஊ": "உ", "ஏ": "எ", "ஓ": "ஒ", "ஆ": "அ", "ள": "ல", "ழ": "ல", "ற": "ர",
  "ன": "ந", "ண": "ந", "ஞ": "ந", "ங": "ந", "ஷ": "ச", "ஸ": "ச", "ஜ": "ச", "ஃ": "",
};
const SCRIPT_RE = new RegExp(`[${Object.keys(SINHALA_MAP).join("")}${Object.keys(TAMIL_MAP).join("")}]`, "g");

/** One word in its plain form: the same letters for the usual spelling variants. */
export function normalizeWord(w: string): string {
  if (/[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(w)) return w.replace(SCRIPT_RE, (c) => SINHALA_MAP[c] ?? TAMIL_MAP[c] ?? c);
  if (/^\d+(\.\d+)?$/.test(w)) return "#";
  let s = SHORT[w] ?? w;
  s = s
    .replace(/ph/g, "f")
    .replace(/(?<=[a-z])h/g, "") // th → t, dh → d, kh → k, ch → c (Singlish spells these both ways)
    .replace(/w/g, "v")
    .replace(/z/g, "s")
    .replace(/ck/g, "k")
    .replace(/q/g, "k")
    .replace(/ou/g, "o")
    .replace(/([a-z])\1+/g, "$1");
  return s;
}

/** Words of a question ready for the classifier: plain spelling, no filler. */
export function classifierWords(tokens: string[]): string[] {
  const out: string[] = [];
  for (const t of tokens) {
    if (!t || FILLER.has(t)) continue;
    const w = normalizeWord(t);
    if (w && !FILLER.has(w)) out.push(w);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Features
// ---------------------------------------------------------------------------

function features(words: string[]): Map<string, number> {
  const f = new Map<string, number>();
  const bump = (k: string, v = 1) => f.set(k, (f.get(k) ?? 0) + v);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    bump(`w:${w}`, 1.5);
    if (i + 1 < words.length) bump(`b:${w}_${words[i + 1]}`, 1);
    if (w === "#") continue;
    const chars = [..." " + w + " "];
    if (chars.length <= 4) {
      bump(`c:${chars.join("")}`);
      continue;
    }
    for (let n = 3; n <= 5; n++) for (let s = 0; s + n <= chars.length; s++) bump(`c:${chars.slice(s, s + n).join("")}`);
  }
  return f;
}

function vectorize(f: Map<string, number>, vocab: Map<string, number>, idf: Float64Array): Vec {
  const v: Vec = new Map();
  let norm = 0;
  for (const [k, c] of f) {
    const id = vocab.get(k);
    if (id === undefined) continue;
    const w = (1 + Math.log(c)) * idf[id];
    v.set(id, w);
    norm += w * w;
  }
  norm = Math.sqrt(norm) || 1;
  for (const [k, w] of v) v.set(k, w / norm);
  return v;
}

// ---------------------------------------------------------------------------
// Training
// ---------------------------------------------------------------------------

export function trainClassifier(examples: ClassifierExample[]): IntentModel {
  const feats = examples.map((e) => features(classifierWords(e.tokens)));
  const vocab = new Map<string, number>();
  const df: number[] = [];
  for (const f of feats)
    for (const k of f.keys()) {
      let id = vocab.get(k);
      if (id === undefined) vocab.set(k, (id = vocab.size));
      df[id] = (df[id] ?? 0) + 1;
    }
  const n = examples.length;
  const idf = new Float64Array(vocab.size);
  for (let i = 0; i < vocab.size; i++) idf[i] = Math.log((n + 1) / (df[i] + 1)) + 1;

  const intents = [...new Set(examples.map((e) => e.intent))];
  const intentIdx = new Map(intents.map((x, i) => [x, i]));
  const postings = new Map<number, [number, number][]>();
  const sums: Vec[] = intents.map(() => new Map());
  feats.forEach((f, i) => {
    const v = vectorize(f, vocab, idf);
    const sum = sums[intentIdx.get(examples[i].intent)!];
    for (const [k, w] of v) {
      let list = postings.get(k);
      if (!list) postings.set(k, (list = []));
      list.push([i, w]);
      sum.set(k, (sum.get(k) ?? 0) + w);
    }
  });
  const centroidPostings = new Map<number, [number, number][]>();
  sums.forEach((sum, ci) => {
    let norm = 0;
    for (const w of sum.values()) norm += w * w;
    norm = Math.sqrt(norm) || 1;
    for (const [k, w] of sum) {
      let list = centroidPostings.get(k);
      if (!list) centroidPostings.set(k, (list = []));
      list.push([ci, w / norm]);
    }
  });
  return { vocab, idf, postings, exampleIntent: examples.map((e) => e.intent), intents, centroidPostings, size: n };
}

// ---------------------------------------------------------------------------
// Classifying
// ---------------------------------------------------------------------------

/**
 * Scores every intent: 0.6 × the best matching example + 0.4 × the intent's
 * average. `score` is the top score (0 to 1), `margin` how far ahead it is of
 * the next intent.
 */
export function classify(model: IntentModel, tokens: string[]): Classification {
  const v = vectorize(features(classifierWords(tokens)), model.vocab, model.idf);
  if (!v.size) return { intent: null, score: 0, margin: 0, ranked: [] };
  const sim = new Float64Array(model.size);
  const cen = new Float64Array(model.intents.length);
  for (const [k, w] of v) {
    for (const [i, x] of model.postings.get(k) ?? []) sim[i] += w * x;
    for (const [c, x] of model.centroidPostings.get(k) ?? []) cen[c] += w * x;
  }
  const best = new Map<Intent, number>();
  sim.forEach((s, i) => {
    const it = model.exampleIntent[i];
    if (s > (best.get(it) ?? 0)) best.set(it, s);
  });
  const ranked: Ranked[] = model.intents
    .map((it, c) => ({ intent: it, score: 0.5 * (best.get(it) ?? 0) + 0.5 * cen[c] }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!ranked.length) return { intent: null, score: 0, margin: 0, ranked };
  return { intent: ranked[0].intent, score: ranked[0].score, margin: ranked[0].score - (ranked[1]?.score ?? 0), ranked: ranked.slice(0, 5) };
}
