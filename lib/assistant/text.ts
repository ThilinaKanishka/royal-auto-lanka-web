/**
 * Vehicle Assistant: text helpers (no database, no AI).
 * Normalising, tokens, fuzzy matching and language detection.
 */
import { SINGLISH_MARKERS, TANGLISH_MARKERS, ENGLISH_MARKERS } from "./synonyms";

export type Lang = "en" | "si" | "ta";

const SINHALA = /[\u0D80-\u0DFF]/;
const TAMIL = /[\u0B80-\u0BFF]/;
export const hasSinhala = (s: string) => SINHALA.test(s);
export const hasTamil = (s: string) => TAMIL.test(s);
export const isLatinWord = (s: string) => /^[a-z0-9.+/-]+$/.test(s);

/**
 * Lower case, NFKC, no zero-width joiners, punctuation to spaces. Dots between
 * digits ("1.3") and slashes inside tyre sizes stay. Sinhala and Tamil letters stay.
 */
export function normalize(input: string): string {
  return input
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .toLowerCase()
    .replace(/[’'`´]/g, "")
    .replace(/(\d)\.(\d)/g, "$1\u0001$2") // keep 1.3
    .replace(/km\s*\/\s*l\b/g, "kmpl")
    .replace(/[^\p{L}\p{M}\p{N}\u0001/+-]+/gu, " ")
    .replace(/(^|\s)[-/+]+|[-/+]+(?=\s|$)/g, " ")
    .replace(/\u0001/g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

/** Words of a normalised text. Hyphens split words ("c-hr" → "c", "hr"; "dba-nze141" → "dba", "nze141"). */
export function tokenize(norm: string): string[] {
  return norm.split(/[\s-]+/).filter(Boolean);
}

/** Plain token form used for matching codes and joined names: letters and digits only. */
export const squash = (s: string) => normalize(s).replace(/[^\p{L}\p{N}.]/gu, "");

/** Optimal string alignment distance (Damerau–Levenshtein with adjacent swaps), stops early above `max`. */
export function editDistance(a: string, b: string, max = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const n = a.length;
  const m = b.length;
  let prev2: number[] = new Array(m + 1).fill(0);
  let prev: number[] = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = new Array<number>(m + 1);
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[m];
}

/** How many typing mistakes a word of this length may have and still match. */
export function allowedTypos(word: string): number {
  const len = [...word].length;
  if (len <= 3) return 0;
  if (len <= 5) return 1;
  return 2;
}

/** True when `word` is `target` with at most the allowed number of mistakes (digits must match exactly). */
export function fuzzyEqual(word: string, target: string): boolean {
  if (word === target) return true;
  const max = Math.min(allowedTypos(word), allowedTypos(target));
  if (max === 0) return false;
  if (word.replace(/\D/g, "") !== target.replace(/\D/g, "")) return false;
  if (word[0] !== target[0] && max < 2) return false; // the first letter is rarely wrong in short words
  return editDistance(word, target, max) <= max;
}

/**
 * The language of a question: Sinhala or Tamil letters decide; Singlish
 * (Sinhala in English letters) answers in Sinhala, "Tanglish" in Tamil, clear
 * English in English, anything else in the site's language.
 */
export function detectLanguage(norm: string, tokens: string[], siteLocale: Lang): { lang: Lang; singlish: boolean } {
  const si = (norm.match(/[\u0D80-\u0DFF]/g) ?? []).length;
  const ta = (norm.match(/[\u0B80-\u0BFF]/g) ?? []).length;
  if (si || ta) return { lang: si >= ta ? "si" : "ta", singlish: false };
  const sing = tokens.filter((t) => SINGLISH_MARKERS.has(t)).length;
  const tang = tokens.filter((t) => TANGLISH_MARKERS.has(t)).length;
  const eng = tokens.filter((t) => ENGLISH_MARKERS.has(t)).length;
  if (sing > 0 && sing >= tang && sing >= eng) return { lang: "si", singlish: true };
  if (tang > 0 && tang > sing && tang >= eng) return { lang: "ta", singlish: false };
  if (eng > 0) return { lang: "en", singlish: false };
  return { lang: siteLocale, singlish: false };
}
