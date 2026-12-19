/**
 * Vehicle Assistant: vehicle name index for names typed with mistakes or in
 * another script ("ප්‍රියුස්",
 * "ஆக்சியோ"). Built from our catalog (model names, brand + name, joined names,
 * local names), the spellings below and the admin's model words.
 *
 * Latin names are compared by a sound-alike key (double letters, y/i, ie/ea/ee,
 * x/ks, c/k/q, z/s, w/v, ph/f, th/t are the same) and then by character-trigram
 * similarity. Sinhala and Tamil names are compared after making long and short
 * vowels and similar letters the same (see classifier.normalizeWord), so a
 * word ending ("ඇක්වාගේ", "அக்வாவின்") does not matter.
 */
import { normalizeWord } from "./classifier";

/** Other spellings of popular models: common mistakes, Sinhala and Tamil. Exact matches; the index also finds close ones. */
export const NAME_SPELLINGS: Record<string, string[]> = {
  "toyota-vitz": ["vitts", "වීට්ස්", "විට්ස", "விட்ஸ", "விட்ச்"],
  "toyota-aqua": ["aqva", "aquwa", "acqua", "akwa", "ඇක්වා", "ඇක්වාව", "ආක්වා", "அக்குவா"],
  "toyota-corolla-axio": ["aksio", "axiyo", "axsio", "aksiyo", "ඇක්සියො", "අක්සියෝ", "அக்ஸியோ"],
  "toyota-premio": ["primio", "premeo", "premiou", "ප්‍රෙමියෝ", "ප්‍රීමියො", "ப்ரீமியோ", "பிரிமியோ"],
  "toyota-allion": ["alion", "alyon", "aliyon", "allyon", "ඇලියෝන්", "අලියන්", "அல்லியன்", "அலியோன்"],
  "toyota-prius": ["preus", "priyus", "ප්‍රයස්", "ප්‍රියස", "ப்ரியுஸ்", "பிரியுஸ்"],
  "toyota-corolla-fielder": ["fildar", "fieldar", "ෆීල්ඩර", "பீல்டர்", "ஃபில்டர்"],
  "toyota-hiace": ["haice", "haiyes", "hiyace", "හයිඇස්", "හයියේස්", "ஹையேஸ்", "ஹைஎஸ்"],
  "toyota-land-cruiser-prado": ["pradoo", "ප්‍රැඩෝ", "ප්‍රාඩො", "ப்ராடோ"],
  "toyota-land-cruiser": ["land cruser", "land crusier", "landcruser", "ලෑන්ඩ් ක්‍රූසර්", "லேண்ட் குரூசர்"],
  "toyota-yaris": ["yaries", "yariz", "යාරිස", "යැරිස්", "யாரிஸ"],
  "toyota-raize": ["raiz", "raize", "රයිස්", "ரைஸ"],
  "toyota-corolla": ["corola", "carolla", "korola", "කොරොල්ලා", "කොරෝලා", "கொரோலா", "கரோலா"],
  "toyota-c-hr": ["සී එච් ආර්", "சி எச் ஆர்"],
  "nissan-leaf": ["lief", "leef", "ලීෆ්", "ලිෆ්", "லீஃப்", "லீப்"],
  "nissan-sunny": ["suny", "sanny", "සනී", "සන්නි", "சன்னி", "சனி"],
  "nissan-march": ["මාච්", "மார்ச்"],
  "nissan-note": ["නෝට්", "நோட்"],
  "toyota-noah": ["noha", "නෝවා", "නෝආ", "நோவா"],
  "toyota-voxy": ["voxi", "vokxy", "වොක්සි", "வொக்ஸி", "வாக்ஸி"],
  "toyota-harrier": ["harier", "hariar", "හැරියර්", "ஹாரியர்"],
  "nissan-serena": ["serina", "sereena", "සෙරීනා", "செரீனா"],
  "toyota-passo": ["paso", "පාසෝ", "பாஸோ"],
};

const SCRIPT = /[\u0D80-\u0DFF\u0B80-\u0BFF]/;

/** Sound-alike key of a Latin name: letters only, usual spelling variants made the same. */
export function nameKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/x/g, "ks")
    .replace(/[cq]/g, "k")
    .replace(/z/g, "s")
    .replace(/w/g, "v")
    .replace(/(ie|ea|ee|ei)/g, "i")
    .replace(/y/g, "i")
    .replace(/oo|ou/g, "o")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/(?<=[a-z])h/g, "");
}

/** Key of a Sinhala or Tamil name: the same letters for vowel lengths and similar sounds, no joiners or signs. */
export function scriptKey(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => normalizeWord(w))
    .join("")
    .replace(/[\u200B-\u200D\u0DCA\u0BCD]/g, ""); // virama / pulli: "ප්‍රියස්" = "පරියස"
}

/** Consonants only (vowel signs dropped): "ප්‍රියුස්" and "ප්‍රියස්" are the same. */
const skeleton = (key: string) => key.replace(/[\u0DCF-\u0DDF\u0DF2\u0DF3\u0BBE-\u0BCC\u0BD7]/g, "");

function grams(s: string): Set<string> {
  const p = ` ${s} `;
  const g = new Set<string>();
  for (let i = 0; i + 3 <= p.length; i++) g.add(p.slice(i, i + 3));
  return g;
}
const dice = (a: Set<string>, b: Set<string>) => {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return (2 * n) / (a.size + b.size || 1);
};

export type NameIndex = {
  latin: Map<string, Set<string>>;
  latinList: { key: string; model: string; grams: Set<string> }[];
  script: { key: string; model: string; grams: Set<string>; skel: string }[];
};

/** Builds the index from (model slug, name) pairs. Names shorter than 4 letters are only matched exactly elsewhere. */
export function buildNameIndex(names: [model: string, name: string][]): NameIndex {
  const latin = new Map<string, Set<string>>();
  const latinList: NameIndex["latinList"] = [];
  const script: NameIndex["script"] = [];
  const seen = new Set<string>();
  for (const [model, name] of names) {
    if (SCRIPT.test(name)) {
      const key = scriptKey(name);
      if (key.length < 2 || seen.has(`s|${model}|${key}`)) continue;
      seen.add(`s|${model}|${key}`);
      script.push({ key, model, grams: grams(key), skel: skeleton(key) });
      continue;
    }
    const key = nameKey(name);
    if (key.length < 4) continue;
    const set = latin.get(key) ?? new Set();
    set.add(model);
    latin.set(key, set);
    if (!seen.has(`l|${model}|${key}`)) {
      seen.add(`l|${model}|${key}`);
      latinList.push({ key, model, grams: grams(key) });
    }
  }
  return { latin, latinList, script };
}

/** Models a Latin word or phrase sounds like (exact key), or is very close to. Empty when unsure. */
export function findLatinName(idx: NameIndex, phrase: string, min = 0.72): { models: string[]; score: number } {
  const key = nameKey(phrase);
  if (key.length < 4) return { models: [], score: 0 };
  const exact = idx.latin.get(key);
  if (exact) return { models: [...exact], score: 1 };
  if (key.length < 5) return { models: [], score: 0 };
  const g = grams(key);
  let best = 0;
  let models = new Set<string>();
  for (const e of idx.latinList) {
    if (Math.abs(e.key.length - key.length) > 3) continue;
    const s = dice(g, e.grams);
    if (s > best + 1e-9) {
      best = s;
      models = new Set([e.model]);
    } else if (Math.abs(s - best) <= 1e-9) models.add(e.model);
  }
  return best >= min ? { models: [...models], score: best } : { models: [], score: 0 };
}

/**
 * Models a Sinhala or Tamil word names: the same key, the key followed by a
 * word ending (at most 3 more letters), the same consonants, or very close
 * (trigram similarity ≥ 0.7).
 */
export function findScriptName(idx: NameIndex, word: string): string[] {
  const key = scriptKey(word);
  if (key.length < 2) return [];
  const exact = idx.script.filter((e) => e.key === key || (key.startsWith(e.key) && e.key.length >= 3 && key.length - e.key.length <= 3));
  if (exact.length) {
    const longest = Math.max(...exact.map((e) => e.key.length));
    return [...new Set(exact.filter((e) => e.key.length === longest).map((e) => e.model))];
  }
  if (key.length < 3) return [];
  const skel = skeleton(key);
  if (skel.length >= 3) {
    const same = [...new Set(idx.script.filter((e) => e.skel === skel).map((e) => e.model))];
    if (same.length === 1) return same;
  }
  const g = grams(key);
  let best = 0;
  let models = new Set<string>();
  for (const e of idx.script) {
    const s = dice(g, e.grams);
    if (s > best + 1e-9) {
      best = s;
      models = new Set([e.model]);
    } else if (Math.abs(s - best) <= 1e-9) models.add(e.model);
  }
  return best >= 0.7 ? [...models] : [];
}
