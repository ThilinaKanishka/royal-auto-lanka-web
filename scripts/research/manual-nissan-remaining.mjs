/**
 * Hand-entered Nissan generations not in the Japanese catalogue (Nissan
 * remaining): Patrol 160, 260 and Y62 (batch 1); Qashqai J11, J12, Navara D40
 * and Pathfinder R51 (batch 2). They go into the existing model files.
 * Every value comes from the source named next to it; nothing is guessed, and
 * values the sources don't give are left out (they show as "–").
 * A grade is the trim name only: gearbox and doors don't make separate grades;
 * only 2WD / 4WD versions are variants. Where a grade came as hardtop and
 * wagon, the wagon's figures are used.
 *
 *   node scripts/research/manual-nissan-remaining.mjs
 *
 * Keeps a generation's priceRange, pros, cons and images.
 */
import fs from "node:fs";

const DIR = "data/vehicle-specs";
const read = (f) => JSON.parse(fs.readFileSync(`${DIR}/${f}.json`, "utf8"));
const t = (en, si, ta) => ({ en, si, ta });
const hpToKw = (hp) => Math.round(hp * 0.7457 * 10) / 10;

// Feature labels: the same keys and translations as the existing files.
const LABELS = new Map();
for (const f of fs.readdirSync(DIR).filter((f) => /^(toyota|nissan)-.*\.json$/.test(f)))
  for (const g of JSON.parse(fs.readFileSync(`${DIR}/${f}`, "utf8")).generations)
    for (const x of g.features ?? []) if (!LABELS.has(x.key)) LABELS.set(x.key, x);
const featureList = (grades) => {
  const keys = [...new Set(grades.flatMap((g) => Object.keys(g.features ?? {})))];
  return [...LABELS.keys()].filter((k) => keys.includes(k)).map((k) => LABELS.get(k));
};

const AU = t("Australian-market grade", "ඕස්ට්‍රේලියානු වෙළඳපොළ ශ්‍රේණිය", "ஆஸ்திரேலிய சந்தை கிரேடு");
const AIRBAGS = { airbag_driver: true, airbag_passenger: true, airbag_side: true, airbag_curtain: true };

// ------------------------------------------------------------- Patrol 160
// auto-data.net generations "Patrol Hardtop (K160)" /en/nissan-patrol-hardtop-k160-generation-87
// and "Patrol Station Wagon (W160)" /en/nissan-patrol-station-wagon-w160-generation-88:
// 1980–1988, engines 2.8 petrol (120/121 Hp, engine code L28 on
// /en/nissan-patrol-hardtop-k160-2.8-k160-121hp-308), 3.2 D (95 Hp), 3.2 TD (110 Hp, 1983–1988).
// cc, kW, Nm, dimensions and kerb weights: ultimatespecs.com /car-specs/Nissan/
//   2.8:  6743/Nissan-Patrol-K160-HardTop-28.html, 6740/Nissan-Patrol-K160-Wagon-28.html
//   3.2 D:  6742/…-HardTop-33-D.html, 6739/…-Wagon-33-D.html
//   3.2 TD: 6741/…-HardTop-33-Turbo-D.html, 6738/…-Wagon-33-Turbo-D.html
// (only versions whose power matches auto-data's are used; ultimatespecs' 118 hp
// "Turbo Diesel" page disagrees and is left out). Gearbox: auto-data says 4-speed,
// ultimatespecs 5-speed, so only "manual" is kept. Tyres are incomplete on the pages
// ("205/- R16"): only the 16-inch wheel is kept. No source names the trim grades,
// engine codes of the diesels or seat counts: left out.
// Wagon figures (hardtop pages: 4105–4110 mm long, 2350 mm wheelbase, 1840 mm high).
const p160 = (base, wg) => [{ ...base, driveType: "4wd", transmission: "manual", wheelSize: 16, ...wg }];
const wg160 = (kg) => ({ weightKg: kg, dimensions: { lengthMm: 4720, widthMm: 1690, heightMm: 1800, wheelbaseMm: 2970 } });
const patrol160 = {
  code: "160",
  chassisCodes: ["K160", "W160"],
  productionStart: 1980,
  productionEnd: 1988,
  bodyType: "suv",
  grades: [
    { name: "2.8 Petrol", variants: p160({ engineCode: "L28", engineCc: 2753, fuelType: "petrol", powerKw: 89, torqueNm: 201 }, wg160(1710)), features: {} },
    { name: "3.2 Diesel", variants: p160({ engineCc: 3246, fuelType: "diesel", powerKw: 70, torqueNm: 216 }, wg160(2020)), features: {} },
    { name: "3.2 Turbo Diesel", variants: p160({ engineCc: 3246, fuelType: "diesel", powerKw: 81, torqueNm: 255 }, wg160(2040)), features: {} },
  ],
};

// ------------------------------------------------------------- Patrol 260
// auto-data.net generations "Patrol Hardtop (K260)" /en/nissan-patrol-hardtop-k260-generation-86
// (1986–1990) and "Patrol Station Wagon (W260)" /en/nissan-patrol-station-wagon-w260-generation-84
// (1986–1995): engines 2.8 petrol (120 Hp, hardtop only), 2.8 TD (116 Hp), 3.2 D (110 Hp).
// 2.8 TD cc, kW, Nm, dimensions and kerb weights: ultimatespecs.com /car-specs/Nissan/
// 6736/Nissan-Patrol-K160-HardTop-28-Turbo-D.html and 6734/…-Wagon-28-Turbo-D.html (1989–1993,
// 116 PS, matching auto-data). 2.8 petrol and 3.2 D: power only (auto-data).
// ultimatespecs' 92 PS 2.8 D (1989–1993) is on no auto-data 260 page: left out.
const wg260 = { dimensions: { lengthMm: 4770, widthMm: 1690, heightMm: 1800, wheelbaseMm: 3000 } };
const patrol260 = {
  code: "260",
  chassisCodes: ["K260", "W260"],
  productionStart: 1986,
  productionEnd: 1995,
  bodyType: "suv",
  grades: [
    { name: "2.8 Petrol", variants: [{ fuelType: "petrol", driveType: "4wd", powerKw: hpToKw(120) }], features: {} },
    {
      name: "2.8 Turbo Diesel",
      // Wagon figures (hardtop page: 4150 mm long, 2380 mm wheelbase, 1860 kg)
      variants: [
        { engineCc: 2826, fuelType: "diesel", transmission: "manual", driveType: "4wd", powerKw: 85, torqueNm: 235, weightKg: 1970, wheelSize: 16, ...wg260 },
      ],
      features: {},
    },
    {
      name: "3.2 Diesel",
      variants: [
        { fuelType: "diesel", driveType: "4wd", powerKw: hpToKw(110) },
      ],
      features: {},
    },
  ],
};

// -------------------------------------------------------------- Patrol Y62
// CarExpert (Australia) grade pages /nissan/patrol/{2013/st-l, 2023/ti, 2023/ti-l,
// 2023/warrior}/features-and-specs. Range pages: 2013 ST-L, Ti, Ti-L; 2020 Ti, Ti-L;
// 2023–2024 Ti, Ti-L, Warrior. ST-L uses the 2013 page (its only year); Ti, Ti-L and
// Warrior the 2023 facelift pages. All: VK56VD 5552 cc V8, 7-speed automatic,
// 298 kW, 560 Nm, 4x4, width 1995, wheelbase 3075, 18-inch alloys, descent control,
// 6 airbags (front, side, curtain). 2023 weights are given "incl. driver", not kerb:
// left out. Debuted 2010 (Y63 reveal coverage: goauto.com.au 2024-09-04, citizen.co.za)
// and still built alongside the Y63 (CarExpert).
const y62 = { engineCode: "VK56VD", engineCc: 5552, fuelType: "petrol", transmission: "automatic", driveType: "4wd", powerKw: 298, torqueNm: 560, wheelSize: 18 };
const y62Dim = (l, h) => ({ lengthMm: l, widthMm: 1995, heightMm: h, wheelbaseMm: 3075 });
const y62Base = { ...AIRBAGS, power_driver_seat: true, rear_camera: true, parking_sensors: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, alloy_wheels: true, third_row_seats: true, downhill_assist: true };
const y62Ti = { ...y62Base, leather_seats: true, navigation: true, adaptive_cruise: true, collision_mitigation: true, lane_assist: true };
const patrolY62 = {
  code: "Y62",
  productionStart: 2010,
  productionEnd: null,
  bodyType: "suv",
  grades: [
    { name: "ST-L", description: AU, variants: [{ ...y62, seats: 8, weightKg: 2742, dimensions: y62Dim(5140, 1940), tyreFront: "265/70R18" }], features: { ...y62Base, leather_seats: false } },
    { name: "Ti", description: AU, variants: [{ ...y62, seats: 8, dimensions: y62Dim(5175, 1940), tyreFront: "265/70R18" }], features: y62Ti },
    { name: "Ti-L", description: AU, variants: [{ ...y62, seats: 7, dimensions: y62Dim(5175, 1955), tyreFront: "265/70R18" }], features: { ...y62Ti, front_seat_heaters: true, sunroof: true } },
    { name: "Warrior", description: AU, variants: [{ ...y62, seats: 8, dimensions: y62Dim(5175, 1940), tyreFront: "295/70R18" }], features: y62Ti },
  ],
};

// ---------------------------------------------------------------- write
function put(file, gens) {
  const doc = read(file);
  for (const gen of gens) {
    const cur = doc.generations.find((g) => g.code === gen.code) ?? {};
    const keep = Object.fromEntries(["priceRange", "pros", "cons", "images"].map((k) => [k, cur[k]]).filter(([, v]) => v !== undefined));
    const keys = featureList(gen.grades);
    // Every grade lists every feature of its generation (null = not known)
    const grades = gen.grades.map((g) => ({ ...g, features: Object.fromEntries(keys.map((k) => [k.key, g.features[k.key] ?? null])) }));
    doc.generations = [...doc.generations.filter((g) => g.code !== gen.code), { ...gen, ...keep, features: keys, grades }];
  }
  doc.generations.sort((a, b) => (a.productionStart ?? 0) - (b.productionStart ?? 0));
  fs.writeFileSync(`${DIR}/${file}.json`, JSON.stringify(doc, null, 2) + "\n");
  console.log(`${file}: ${gens.map((g) => `${g.code} ${g.grades.length} grades`).join(", ")}`);
}

put("nissan-patrol", [patrol160, patrol260, patrolY62]);
