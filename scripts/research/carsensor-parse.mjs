/**
 * Research helper: reads one cached Carsensor catalogue trim page
 * (…/F001/M001G001/) into a trim row: name, chassis code, production period,
 * specs and equipment. Values Carsensor doesn't give stay null.
 */
import { FEATURES, OPTION } from "./features.mjs";

const text = (html) =>
  html
    .replace(/<br\s*\/?>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, "")
    .trim();

/** Every th → td pair on the page, in order (labels can repeat). */
function cells(html) {
  const out = [];
  // A header cell never contains another <th (group headers like "エアバック" sit before their rows)
  for (const m of html.matchAll(/<th[^>]*>((?:(?!<th)[\s\S])*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/g)) out.push([text(m[1]), text(m[2])]);
  return out;
}

const num = (s) => {
  const m = String(s ?? "").replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
};

/** ◯ = standard, △ = option, - = not available (shown as ✗ like before). */
function mark(v) {
  if (v == null || v === "") return null;
  if (v.includes("◯") || v.includes("○")) return true;
  if (v.includes("△")) return OPTION;
  if (/^[-－―]+$/.test(v) || v.includes("（-）") || v.includes("(-)")) return false;
  return null;
}

function transmission(raw) {
  const r = raw.normalize("NFKC").toUpperCase();
  if (!r || r === "-") return { transmission: null, transRaw: null };
  const short = r.replace(/^(フロア|コラム|インパネ)/, "").replace(/(フロア|コラム|インパネ)/g, "");
  if (r.includes("CVT")) return { transmission: "cvt", transRaw: "CVT" };
  if (/DCT|DSG/.test(r)) return { transmission: "dct", transRaw: short };
  if (/SMT|AMT|MMT|シーケンシャル/.test(r)) return { transmission: "amt", transRaw: short };
  if (r.includes("MT")) return { transmission: "manual", transRaw: short.match(/\d?MT/)?.[0] ?? "MT" };
  if (r.includes("AT") || r.includes("無段")) return { transmission: r.includes("無段") ? "cvt" : "automatic", transRaw: short.match(/\d*AT/)?.[0] ?? short };
  return { transmission: null, transRaw: short };
}

/** "2007年6月～2009年9月生産モデル" → { from: 200706, to: 200909 } (to null = still made) */
function period(s) {
  const ms = [...(s ?? "").matchAll(/(\d{4})年(\d{1,2})月/g)].map((m) => Number(m[1]) * 100 + Number(m[2]));
  return { from: ms[0] ?? null, to: ms[1] ?? null };
}

export function parseTrimPage(html) {
  const crumbs = [...html.matchAll(/"name":"([^"]*)"\}\}/g)].map((m) => m[1]);
  const name = crumbs.at(-1)?.trim() ?? "";
  const periodText = crumbs.at(-2) ?? html.match(/（([^）]*生産モデル)）/)?.[1] ?? "";
  const c = cells(html);
  const get = (label) => c.find(([k]) => k === label)?.[1] ?? null;
  const getStart = (label) => c.find(([k]) => k.startsWith(label))?.[1] ?? null;

  const chassisFull = get("型式") ?? "";
  // "DBA-NZT260" → "NZT260"; "E-AE100" → "AE100"
  const chassis = (chassisFull.split(/[-－]/).pop() ?? "").replace(/[^A-Z0-9]/gi, "").toUpperCase() || null;

  const fuelRaw = get("使用燃料") ?? "";
  const hybrid = /ハイブリッド|HYBRID/i.test(name) || c.some(([k, v]) => /モーター(最高出力|型式)/.test(k) && v && v !== "-");
  const plugin = /PHV|PHEV|プラグイン/i.test(name);
  const electric = /電気/.test(fuelRaw);
  const fuelType = electric ? "electric" : plugin ? "plugin_hybrid" : hybrid ? "hybrid" : /軽油/.test(fuelRaw) ? "diesel" : /レギュラー|ハイオク|ガソリン/.test(fuelRaw) ? "petrol" : null;

  const driveRaw = get("駆動方式") ?? "";
  const driveType = /4WD|AWD|四輪/.test(driveRaw.normalize("NFKC")) ? "4wd" : /FF|FR|MR|RR|2WD/.test(driveRaw.normalize("NFKC")) ? "2wd" : null;

  // Power: "110ps", "81kW(110ps)" or "110ps/6000rpm"
  const pRaw = (getStart("最高出力") ?? "").normalize("NFKC");
  const kw = pRaw.match(/(\d+(?:\.\d+)?)\s*kw/i);
  const ps = pRaw.match(/(\d+(?:\.\d+)?)\s*ps/i) ?? pRaw.match(/^(\d+(?:\.\d+)?)/);
  const powerKw = kw ? Number(kw[1]) : ps ? Math.round((Number(ps[1]) / 1.35962) * 10) / 10 : null;

  // Torque: "140（14.3）/4400" in N·m (kg·m), or "14.3/4400" in kg·m
  const tPair = c.find(([k]) => k.startsWith("最大トルク"));
  let torqueNm = null;
  if (tPair && tPair[1] && tPair[1] !== "-") {
    const first = num(tPair[1].split("/")[0]);
    if (first) torqueNm = /n・m|N・m|Nm/i.test(tPair[0]) ? first : Math.round(first * 9.80665);
  }

  const econ = {};
  for (const [k, v] of c) {
    const val = num(v);
    if (!val || !/燃費/.test(k)) continue;
    if (/10[.・]?15/.test(k)) econ["10-15"] ??= val;
    else if (/JC08/.test(k)) econ.JC08 ??= val;
    else if (/WLTC/.test(k)) econ.WLTC ??= val;
  }

  const features = {};
  for (const [key, f] of Object.entries(FEATURES)) {
    let v;
    if (key === "auto_air_conditioning") {
      const ac = get("エアコン・クーラー") ?? "";
      v = /オートエアコン（◯）|オートエアコン\(◯\)/.test(ac) ? true : /オートエアコン（△）/.test(ac) ? OPTION : ac ? false : null;
    } else if (key === "power_sliding_doors") {
      const both = mark(get("両側電動スライドドア"));
      const one = mark(get("片側電動スライドドア"));
      v =
        both === true ? { en: "Both sides", si: "දෙපැත්තේම", ta: "இரு பக்கமும்" } : one === true ? { en: "One side", si: "එක් පැත්තක්", ta: "ஒரு பக்கம்" } : both === OPTION || one === OPTION ? OPTION : both === false || one === false ? false : null;
    } else if (key === "abs") {
      v = mark(get("ABS"));
    } else if (key === "third_row_seats") {
      const s = get("3列目シート");
      v = s == null ? null : s === "-" ? false : true;
    } else {
      v = mark(get(f.jp));
    }
    if (v !== null && v !== undefined) features[key] = v;
  }

  // Model code (katashiki) exactly as shown: "DBA-NZT260", "E-AE100"
  const modelCode = chassisFull.normalize("NFKC").replace(/\s+/g, "").toUpperCase();

  // Tyres: the two cells after the "タイヤサイズ" header (前 = front, 後 = rear)
  // "185/70R14", "195/65R15 91S", "7.00R16-12PR", "165R13-6PR", "6.50-16"
  const tyre = (v) => {
    const t = (v ?? "").normalize("NFKC").replace(/\s+/g, " ").trim().toUpperCase();
    return /^\d{3}\/\d{2}Z?R\d{2}|^\d{3}R\d{2}|^\d+(\.\d+)?R?-?\d{2}/.test(t) ? t : null;
  };
  const tyreAt = c.findIndex(([k, v]) => k === "前" && tyre(v));
  const tyreFront = tyreAt >= 0 ? tyre(c[tyreAt][1]) : null;
  const tyreRear = tyreAt >= 0 && c[tyreAt + 1]?.[0] === "後" ? tyre(c[tyreAt + 1][1]) : null;

  // Body colours: Japanese names; "、" separates them
  const colourList = (v) =>
    (v ?? "")
      .normalize("NFKC")
      .split(/[、,]/)
      .map((s) => s.trim())
      .filter((s) => s && s !== "-");
  const colours = [
    ...colourList(get("標準色")).map((ja) => ({ ja, option: false })),
    ...colourList(get("オプション色")).map((ja) => ({ ja, option: true })),
  ];

  return {
    name,
    chassis,
    modelCode: /^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(modelCode) ? modelCode : null,
    tyreFront,
    tyreRear,
    colours,
    leather: mark(get("本革シート")),
    period: period(periodText),
    doors: num(get("ドア数")),
    ...transmission(get("ミッション") ?? ""),
    driveType,
    engineCode: (get("エンジン型式") ?? "").replace(/^-$/, "") || null,
    engineCc: num(get("総排気量")),
    fuelType,
    powerKw,
    torqueNm,
    economy: econ,
    weightKg: num(get("車両重量")),
    seats: num(get("乗車定員")),
    // New price (in 10,000 yen) of the trims listed in the "other grades" table, by page
    prices: Object.fromEntries(
      [...html.matchAll(/href="\/catalog\/[^"]*\/(M\d+G\d+)\/">[^<]*<\/a>[\s\S]*?<p class="defaultTable__text">([\d.,]+)万円/g)].map((m) => [m[1], num(m[2])]),
    ),
    features,
  };
}
