/**
 * Hand-entered Honda Civic generations not in the Carsensor catalogue (Honda batch 1):
 * - SL (2nd generation, 1979–1983) and AG (3rd generation "Wonder Civic", 1983–1987):
 *   Honda's own spec sheets in the official auto-archive.
 * - FB (9th generation sedan, 2011–2015): Malaysian-market grades from paultan.org.
 * Every value comes from the source named next to it; nothing is guessed, and values the
 * sources don't give are left out (they show as "–").
 * A grade is the trim name only: the gearbox and the number of doors don't make separate
 * grades (where a trim was sold with both, the automatic's figures are used; where it was
 * sold with 3 and 5 doors or as a sedan, those of the version with the most doors, as
 * mergeBody does). Only 2WD / 4WD versions are variants.
 *
 * Run AFTER build-carsensor.mjs honda-civic (that rebuild replaces the FB generation and
 * drops these grades):
 *   node scripts/research/manual-honda-batch-1.mjs
 *
 * Writes data/vehicle-specs/honda-civic.json, keeping a generation's priceRange, pros, cons
 * and images.
 */
import fs from "node:fs";

const DIR = "data/vehicle-specs";
const read = (f) => JSON.parse(fs.readFileSync(`${DIR}/${f}.json`, "utf8"));
const t = (en, si, ta) => ({ en, si, ta });
const psToKw = (ps) => Math.round(ps * 0.7355 * 10) / 10;
const hpToKw = (hp) => Math.round(hp * 0.7457 * 10) / 10;
const kgmToNm = (kgm) => Math.round(kgm * 9.80665);

// Feature labels: the same keys and translations as the existing files.
const LABELS = new Map();
for (const f of fs.readdirSync(DIR).filter((f) => /^(toyota|nissan|honda)-.*\.json$/.test(f)))
  for (const g of JSON.parse(fs.readFileSync(`${DIR}/${f}`, "utf8")).generations)
    for (const x of g.features ?? []) if (!LABELS.has(x.key)) LABELS.set(x.key, x);
const featureList = (grades) => {
  const keys = [...new Set(grades.flatMap((g) => Object.keys(g.features ?? {})))];
  return [...LABELS.keys()].filter((k) => keys.includes(k) && grades.some((g) => g.features[k] === true || typeof g.features[k] === "string" || (g.features[k] && typeof g.features[k] === "object"))).map((k) => LABELS.get(k));
};

const MY = t("Malaysian-market grade", "මැලේසියානු වෙළඳපොළ ශ්‍රේණිය", "மலேசிய சந்தை கிரேடு");

// Honda auto-archive pages: the line-up when each model ended. The archive lists the grades
// on sale at that moment, so grades dropped earlier in a generation are not in it.
// Fuel economy: Honda gives 10-mode and 60 km/h figures, which are not WLTC, JC08 or 10-15
// tests: left out. "Hondamatic" (Honda's automatic) counts as an automatic.
// "1.59" litres for the ZC engine (page) = 1590 cc.
const A = "https://www.honda.co.jp/auto-archive/civic";
const v = (o) => ({ driveType: "2wd", fuelType: "petrol", seats: 5, ...o });

// ------------------------------------------------- SL: 2nd generation (1979–1983)
// 3-door: {A}/2-3door/1983/{13gl,13lx,13se,15ce,15cx,15se}_sy.html (1979.7 announced,
// ended 1983.8); 5-door: {A}/5door/1983/{13gf,13lx,13se,15cf,15se}_sy.html;
// 4-door sedan: {A}/4door/1983/{cf,cl,ex}_sy.html (ended 1983.9);
// Civic Country wagon: {A}/5door/country1983/cnt_sy.html.
const ej = { engineCode: "EJ", engineCc: 1335, powerKw: psToKw(68), torqueNm: kgmToNm(10.0) };
const em = { engineCode: "EM", engineCc: 1488, powerKw: psToKw(80), torqueNm: kgmToNm(12.3) };
const d3 = { lengthMm: 3760, widthMm: 1580, heightMm: 1350, wheelbaseMm: 2250 };
const d5 = { lengthMm: 3830, widthMm: 1580, heightMm: 1350, wheelbaseMm: 2320 };
const d4 = { lengthMm: 4090, widthMm: 1580, heightMm: 1350, wheelbaseMm: 2320 };
const tyre = (s, w) => ({ tyreFront: s, wheelSize: w });
const sl = {
  code: "SL",
  chassisCodes: ["SL", "SR", "SS", "ST", "WD"],
  productionStart: 1979,
  productionEnd: 1983,
  bodyType: "hatchback",
  grades: [
    // 3-door only; 4MT or Hondamatic
    { name: "1.3 GL", variants: [v({ ...ej, transmission: "automatic", weightKg: 730, dimensions: d3, modelCodes: ["E-SL"], ...tyre("6.00-12-4PR", 12) })], features: {} },
    // 3-door (5MT) and 5-door (5MT or Hondamatic): the 5-door Hondamatic
    { name: "1.3 LX", variants: [v({ ...ej, transmission: "automatic", weightKg: 770, dimensions: d5, modelCodes: ["E-SL", "E-SS"], ...tyre("145SR13", 13) })], features: {} },
    // 3-door and 5-door, 4MT or Hondamatic (the 5-door page also says E-SL)
    { name: "1.3 SE", variants: [v({ ...ej, transmission: "automatic", weightKg: 755, dimensions: d5, modelCodes: ["E-SL"], ...tyre("6.00-12-4PR", 12) })], features: {} },
    // 5-door only; 4MT or Hondamatic
    { name: "1.3 GF", variants: [v({ ...ej, transmission: "automatic", weightKg: 760, dimensions: d5, modelCodes: ["E-SS"], ...tyre("6.00-12-4PR", 12) })], features: {} },
    { name: "1.5 CE", variants: [v({ ...em, transmission: "manual", weightKg: 760, dimensions: d3, modelCodes: ["E-SR"], ...tyre("145SR13", 13) })], features: {} },
    { name: "1.5 CX", variants: [v({ ...em, powerKw: psToKw(85), transmission: "manual", weightKg: 780, dimensions: { ...d3, lengthMm: 3870 }, modelCodes: ["E-SR"], ...tyre("155SR13", 13) })], features: {} },
    // 3-door (4MT) and 5-door (4MT or Hondamatic)
    { name: "1.5 SE", variants: [v({ ...em, transmission: "automatic", weightKg: 770, dimensions: d5, modelCodes: ["E-SR", "E-ST"], ...tyre("6.00-12-4PR", 12) })], features: {} },
    // 5-door (5MT or Hondamatic, 780 kg) and sedan (5MT or Hondamatic with overdrive)
    { name: "1.5 CF", variants: [v({ ...em, transmission: "automatic", weightKg: 780, dimensions: d5, modelCodes: ["E-ST"], ...tyre("145SR13", 13) })], features: {} },
    // sedan only
    { name: "1.5 CL", variants: [v({ ...em, transmission: "manual", weightKg: 785, dimensions: d4, modelCodes: ["E-ST"], ...tyre("6.15-13-4PR", 13) })], features: {} },
    { name: "1.5 EX", variants: [v({ ...em, transmission: "automatic", weightKg: 835, dimensions: d4, modelCodes: ["E-ST"], ...tyre("155SR13", 13) })], features: {} },
    // Civic Country wagon (5MT or Hondamatic; 840 kg without air conditioning)
    {
      name: "1.5 Country",
      variants: [v({ ...em, transmission: "automatic", weightKg: 840, dimensions: { lengthMm: 4085, widthMm: 1580, heightMm: 1380, wheelbaseMm: 2320 }, modelCodes: ["E-WD"], ...tyre("155SR13", 13) })],
      features: {},
    },
  ],
};

// ---------------------------------- AG: 3rd generation "Wonder Civic" (1983–1987)
// 3-door: {A}/2-3door/1987/{23e,23l,25i,25m,25r,si}_sy.html (1983.9 announced, ended 1987.8);
// sedan: {A}/4door/1987/{35g,35i,35m,si}_sy.html. The 5-door Civic Shuttle of this
// generation is in its own file.
const ev = { engineCode: "EV", engineCc: 1342, powerKw: psToKw(80), torqueNm: kgmToNm(11.3) };
const ew90 = { engineCode: "EW", engineCc: 1488, powerKw: psToKw(90), torqueNm: kgmToNm(12.8) };
const ew100 = { engineCode: "EW", engineCc: 1488, powerKw: psToKw(100), torqueNm: kgmToNm(13.2) };
const zc = { engineCode: "ZC", engineCc: 1590, powerKw: psToKw(135), torqueNm: kgmToNm(15.5) };
const h3 = { lengthMm: 3810, widthMm: 1630, heightMm: 1340, wheelbaseMm: 2380 };
const s4 = { lengthMm: 4145, widthMm: 1630, heightMm: 1385, wheelbaseMm: 2450 };
const ag = {
  code: "AG",
  chassisCodes: ["AG", "AH", "AK", "AT", "AU"],
  productionStart: 1983,
  productionEnd: 1987,
  bodyType: "hatchback",
  grades: [
    { name: "1.3 23E", variants: [v({ ...ev, transmission: "manual", weightKg: 755, dimensions: h3, modelCodes: ["E-AG"], ...tyre("165/70SR13", 13) })], features: {} },
    { name: "1.3 23L", variants: [v({ ...ev, transmission: "automatic", weightKg: 770, dimensions: h3, modelCodes: ["E-AG"], ...tyre("155SR13", 13) })], features: {} },
    { name: "1.5 25M", variants: [v({ ...ew90, transmission: "manual", weightKg: 770, dimensions: h3, modelCodes: ["E-AH"], ...tyre("155SR13", 13) })], features: {} },
    // 4MT, 5MT or Hondamatic
    { name: "1.5 25R", variants: [v({ ...ew90, transmission: "automatic", weightKg: 810, dimensions: h3, modelCodes: ["E-AH"], ...tyre("165/70SR13", 13) })], features: {} },
    { name: "1.5 25i", variants: [v({ ...ew100, transmission: "automatic", weightKg: 830, dimensions: h3, modelCodes: ["E-AH"], ...tyre("175/70SR13", 13) })], features: {} },
    { name: "1.5 35M", variants: [v({ ...ew90, transmission: "automatic", weightKg: 820, dimensions: s4, modelCodes: ["E-AK"], ...tyre("155SR13", 13) })], features: {} },
    { name: "1.5 35G", variants: [v({ ...ew90, transmission: "automatic", weightKg: 840, dimensions: s4, modelCodes: ["E-AK"], ...tyre("165/70SR13", 13) })], features: {} },
    { name: "1.5 35i", variants: [v({ ...ew100, transmission: "automatic", weightKg: 850, dimensions: s4, modelCodes: ["E-AK"], ...tyre("175/70SR13", 13) })], features: {} },
    // 3-door (E-AT) and sedan (E-AU), 5MT or 3-speed automatic: the sedan automatic
    { name: "1.6 Si", variants: [v({ ...zc, transmission: "automatic", weightKg: 930, dimensions: s4, modelCodes: ["E-AT", "E-AU"], ...tyre("185/60R14", 14) })], features: {} },
  ],
};

// --------------------------------------------- FB: 9th generation sedan (Malaysia)
// paultan.org research pages: https://paultan.org/research/honda/civic/fb/{1.8s-2014,2.0s-2014,
// navi-2014,hybrid-1.5l-2013}/ (2012 launch line-up). Engine codes are not given: left out.
// Equipment: only items the pages list as fitted (the 2014 facelift added airbags and
// cruise control to some grades; the pre-facelift pages are used).
const fbDim = { lengthMm: 4525, widthMm: 1755, heightMm: 1435, wheelbaseMm: 2670 };
const fbBase = { abs: true, stability_control: true, parking_sensors: true, auto_air_conditioning: true, alloy_wheels: true, airbag_driver: true, airbag_passenger: true };
const fb20 = { engineCc: 1997, powerKw: hpToKw(153), torqueNm: 190, transmission: "automatic", weightKg: 1270, dimensions: fbDim, tyreFront: "215/45R17", wheelSize: 17 };
const fb20F = { ...fbBase, airbag_side: true, leather_seats: true, power_driver_seat: true, cruise_control: true, keyless_entry: true, push_start: true };
const fbGrades = [
  {
    name: "1.8S",
    description: MY,
    variants: [v({ engineCc: 1798, powerKw: hpToKw(139), torqueNm: 174, transmission: "automatic", weightKg: 1225, dimensions: fbDim, tyreFront: "205/55R16", wheelSize: 16 })],
    features: fbBase,
  },
  { name: "2.0S", description: MY, variants: [v(fb20)], features: fb20F },
  { name: "2.0 Navi", description: MY, variants: [v(fb20)], features: { ...fb20F, navigation: true, rear_camera: true } },
  {
    name: "1.5 Hybrid",
    description: MY,
    variants: [v({ fuelType: "hybrid", engineCc: 1497, powerKw: hpToKw(93), torqueNm: 121, transmission: "cvt", weightKg: 1280, dimensions: { ...fbDim, heightMm: 1430 }, tyreFront: "195/65R15", wheelSize: 15 })],
    features: { ...fbBase, airbag_side: true, leather_seats: true, rear_camera: true, cruise_control: true, keyless_entry: true, push_start: true },
  },
];

// ---------------------------------------------------------------- write
const FILE = "honda-civic";
const doc = read(FILE);
const withKeys = (gen) => {
  const keys = featureList(gen.grades);
  return { ...gen, features: keys, grades: gen.grades.map((g) => ({ ...g, features: Object.fromEntries(keys.map((k) => [k.key, g.features?.[k.key] ?? null])) })) };
};
for (const gen of [sl, ag]) {
  const cur = doc.generations.find((g) => g.code === gen.code) ?? {};
  const keep = Object.fromEntries(["priceRange", "pros", "cons", "images"].map((k) => [k, cur[k]]).filter(([, x]) => x !== undefined));
  doc.generations = [...doc.generations.filter((g) => g.code !== gen.code), withKeys({ ...gen, ...keep })];
}
// FB: the Carsensor generation (Type R FK2) plus the Malaysian sedan grades
const fb = doc.generations.find((g) => g.code === "FB");
if (!fb) throw new Error("Run build-carsensor.mjs honda-civic first: no FB generation");
fb.grades = [...fbGrades, ...fb.grades.filter((g) => !fbGrades.some((x) => x.name === g.name))];
fb.productionStart = 2011;
Object.assign(fb, withKeys(fb));
doc.generations.sort((a, b) => (a.productionStart ?? 0) - (b.productionStart ?? 0));
fs.writeFileSync(`${DIR}/${FILE}.json`, JSON.stringify(doc, null, 2) + "\n");
console.log(`${FILE}: SL ${sl.grades.length}, AG ${ag.grades.length}, FB ${fb.grades.length} grades`);
