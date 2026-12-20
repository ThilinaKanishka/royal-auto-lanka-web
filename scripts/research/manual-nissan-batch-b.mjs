/**
 * Hand-entered Nissan models not in the Japanese catalogue (Nissan batch B):
 * Pathfinder R52, Navara D23, Sentra B18, Almera N17 and N18.
 * Every value comes from the source named next to it; nothing is guessed, and
 * values the sources don't give are left out (they show as "–").
 * A grade is the trim name only: the gearbox doesn't make a separate grade
 * (where a trim was sold with both, the automatic's figures are used); only
 * 2WD / 4WD versions are variants.
 *
 *   node scripts/research/manual-nissan-batch-b.mjs
 *
 * Writes data/vehicle-specs/nissan-{pathfinder,navara,sentra,almera}.json,
 * keeping a generation's priceRange, pros, cons and images.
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
const MY = t("Malaysian-market grade", "මැලේසියානු වෙළඳපොළ ශ්‍රේණිය", "மலேசிய சந்தை கிரேடு");
const US = t("US-market grade", "ඇමරිකානු වෙළඳපොළ ශ්‍රේණිය", "அமெரிக்க சந்தை கிரேடு");
const OPTION = t("Option", "විකල්ප", "விருப்பத்தேர்வு");
const AIRBAGS = { airbag_driver: true, airbag_passenger: true, airbag_side: true, airbag_curtain: true };

// ------------------------------------------------------------ Pathfinder R52
// CarExpert (Australia), 2017 grade pages /nissan/pathfinder/2017/{st,st-l,ti}/features-and-specs
// (2017 facelift figures); Ti tyre and ST airbags/seats from the 2014 pages
// /nissan/pathfinder/2014/{st,ti}/features-and-specs. Configuration links start in 2013.
// Kerb weights are listed but not tied to a version: left out.
const pfDim = { lengthMm: 5042, widthMm: 1960, heightMm: 1766, wheelbaseMm: 2900 };
const pf35 = { engineCode: "VQ35DD", engineCc: 3498, fuelType: "petrol", transmission: "cvt", powerKw: 202, torqueNm: 340, seats: 7, dimensions: pfDim };
const pf25 = { engineCode: "QR25", engineCc: 2488, fuelType: "hybrid", transmission: "cvt", powerKw: 188, torqueNm: 330, seats: 7, dimensions: pfDim };
const pfTyre = (ti) => (ti ? { tyreFront: "235/55R20", wheelSize: 20 } : { tyreFront: "235/65R18", wheelSize: 18 });
const pf2 = (base, ti) => [
  { name: "2WD", ...base, driveType: "2wd", ...pfTyre(ti) },
  { name: "4WD", ...base, driveType: "4wd", ...pfTyre(ti) },
];
const pfST = { ...AIRBAGS, third_row_seats: true, alloy_wheels: true, keyless_entry: true };
const pfSTL = { alloy_wheels: true, keyless_entry: true, navigation: true, adaptive_cruise: true, rear_camera: true, parking_sensors: true };
const pfTi = { ...pfSTL, sunroof: true };
const pathfinder = {
  code: "R52",
  productionStart: 2013,
  bodyType: "suv",
  grades: [
    { name: "ST", description: AU, variants: pf2(pf35, false), features: pfST },
    { name: "ST-L", description: AU, variants: pf2(pf35, false), features: pfSTL },
    { name: "Ti", description: AU, variants: pf2(pf35, true), features: pfTi },
    { name: "Hybrid ST", description: AU, variants: [{ ...pf25, driveType: "2wd", ...pfTyre(false) }], features: pfST },
    { name: "Hybrid ST-L 4WD", description: AU, variants: [{ ...pf25, driveType: "4wd", ...pfTyre(false) }], features: { ...pfSTL, downhill_assist: true } },
    { name: "Hybrid Ti 4WD", description: AU, variants: [{ ...pf25, driveType: "4wd", ...pfTyre(true) }], features: { ...pfTi, downhill_assist: true } },
  ],
};

// --------------------------------------------------------------- Navara D23
// CarExpert (Australia), 2019 dual-cab utility pages: ST-X automatic 4x4
// /nissan/navara/2019-st-x-2-3l-utility-4x4-diesel-automatic-jowkawmm20191101, N-TREK
// /nissan/navara/2019/n-trek/features-and-specs, ST /nissan/navara/2019/st/features-and-specs,
// RX /nissan/navara/2019/rx/features-and-specs. "Went on sale in late-2015" (2019 range page).
// RX engine code (YS23DDT / YD25 on the same page), ST height and the kerb weights of
// ST, RX and N-TREK are not clear on the pages: left out.
const nv = { engineCc: 2298, fuelType: "diesel", transmission: "automatic" };
const nvTwin = { ...nv, engineCode: "YS23DDTT", powerKw: 140, torqueNm: 450 };
const nvTop = { ...AIRBAGS, leather_seats: true, power_driver_seat: true, alloy_wheels: true, navigation: true, rear_camera: true, parking_sensors: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, downhill_assist: true };
const navara = {
  code: "D23",
  productionStart: 2015,
  bodyType: "pickup",
  grades: [
    {
      name: "RX",
      description: AU,
      variants: [
        { name: "2WD", ...nv, powerKw: 120, torqueNm: 403, driveType: "2wd" },
        { name: "4WD", ...nv, powerKw: 120, torqueNm: 403, driveType: "4wd" },
      ],
      features: {},
    },
    {
      name: "ST",
      description: AU,
      // Tyre: width 255, profile 70, 16-inch alloy (page)
      variants: ["2wd", "4wd"].map((d) => ({ name: d.toUpperCase(), ...nvTwin, driveType: d, dimensions: { lengthMm: 5255, widthMm: 1850, wheelbaseMm: 3150 }, tyreFront: "255/70R16", wheelSize: 16 })),
      features: { alloy_wheels: true },
    },
    {
      name: "ST-X 4WD",
      description: AU,
      variants: [{ ...nvTwin, driveType: "4wd", dimensions: { lengthMm: 5255, widthMm: 1850, heightMm: 1780, wheelbaseMm: 3150 }, tyreFront: "255/60R18", wheelSize: 18 }],
      features: nvTop,
    },
    {
      name: "N-TREK 4WD",
      description: AU,
      variants: [{ ...nvTwin, driveType: "4wd", seats: 5, dimensions: { lengthMm: 5255, widthMm: 1850, heightMm: 1855, wheelbaseMm: 3150 }, tyreFront: "255/60R18", wheelSize: 18 }],
      features: nvTop,
    },
  ],
};

// --------------------------------------------------------------- Sentra B18
// Nissan USA, 2020 Nissan Sentra press kit (specifications, 16 Dec 2019):
// usa.nissannews.com/en-US/releases/2020-nissan-sentra-press-kit. mm and kg from
// auto-data.net (nissan-sentra-viii-b18-2.0-149hp-xtronic-38790 / -sr-…-38791),
// matching the press kit's inches and pounds. 149 hp, 146 lb-ft.
const sn = { engineCode: "MR20DD", engineCc: 1997, fuelType: "petrol", transmission: "cvt", driveType: "2wd", powerKw: hpToKw(149), torqueNm: 198, seats: 5, bootL: 405 };
const snDim = (h) => ({ lengthMm: 4641, widthMm: 1816, heightMm: h, wheelbaseMm: 2713 });
const snAll = { ...AIRBAGS, abs: true, stability_control: true, traction_control: true, brake_assist: true, collision_mitigation: true, lane_assist: true, blind_spot_monitor: true, auto_high_beam: true, cruise_control: true, rear_camera: true, push_start: true, leather_seats: false, power_driver_seat: false };
const sentra = {
  code: "B18",
  productionStart: 2020,
  bodyType: "sedan",
  grades: [
    { name: "S", description: US, variants: [{ ...sn, weightKg: 1382, dimensions: snDim(1445), tyreFront: "205/55R16", wheelSize: 16 }], features: { ...snAll, adaptive_cruise: false, front_seat_heaters: false, sunroof: false, alloy_wheels: false, keyless_entry: false, auto_air_conditioning: false, front_fog_lamps: false } },
    { name: "SV", description: US, variants: [{ ...sn, weightKg: 1381, dimensions: snDim(1445), tyreFront: "205/55R16", wheelSize: 16 }], features: { ...snAll, adaptive_cruise: true, front_seat_heaters: OPTION, sunroof: OPTION, alloy_wheels: true, keyless_entry: true, auto_air_conditioning: true, front_fog_lamps: false } },
    { name: "SR", description: US, variants: [{ ...sn, weightKg: 1399, dimensions: snDim(1448), tyreFront: "215/45R18", wheelSize: 18 }], features: { ...snAll, adaptive_cruise: true, front_seat_heaters: OPTION, sunroof: OPTION, alloy_wheels: true, keyless_entry: true, auto_air_conditioning: true, front_fog_lamps: true } },
  ],
};

// --------------------------------------------------------------- Almera N17
// paultan.org (Malaysia): /research/nissan/almera/n17/1.5l-{e-at,v-at,vl-at}-2014/
// (the E was also sold as a 5MT; the automatic's figures are used). 101 hp, 139 Nm.
// Years from the N17 (2012–2014) and N17 facelift (2015–2020) index pages, whose
// specs match the 2014 pages.
const n17 = { engineCc: 1498, fuelType: "petrol", transmission: "automatic", driveType: "2wd", powerKw: hpToKw(101), torqueNm: 139, seats: 5, bootL: 490, dimensions: { lengthMm: 4425, widthMm: 1695, heightMm: 1510, wheelbaseMm: 2600 }, tyreFront: "185/65R15", wheelSize: 15 };
const n17F = { airbag_driver: true, abs: true, stability_control: false, parking_sensors: true, isofix: true };
const almeraN17 = {
  code: "N17",
  productionStart: 2012,
  productionEnd: 2020,
  bodyType: "sedan",
  grades: [
    { name: "E", description: MY, variants: [{ ...n17, weightKg: 1035 }], features: { ...n17F, airbag_passenger: false, alloy_wheels: false, keyless_entry: false, push_start: false, auto_air_conditioning: false } },
    { name: "V", description: MY, variants: [{ ...n17, weightKg: 1045 }], features: { ...n17F, airbag_passenger: true, alloy_wheels: true, keyless_entry: false, push_start: false, auto_air_conditioning: false, front_fog_lamps: true } },
    { name: "VL", description: MY, variants: [{ ...n17, weightKg: 1045 }], features: { ...n17F, airbag_passenger: true, alloy_wheels: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, front_fog_lamps: true } },
  ],
};

// --------------------------------------------------------------- Almera N18
// paultan.org (Malaysia): /research/nissan/almera/n18/turbo-1.0-{vl,vlp,vlt}-{2023,2026}/
// (same figures both years). 999 cc three-cylinder turbo, 99 hp, 152 Nm, CVT.
// Index page: 2020–present. Leather seats are a dealer option on every grade.
const n18 = { engineCc: 999, fuelType: "petrol", transmission: "cvt", driveType: "2wd", powerKw: hpToKw(99), torqueNm: 152, seats: 5, bootL: 482, dimensions: { lengthMm: 4495, widthMm: 1740, heightMm: 1460, wheelbaseMm: 2620 } };
const n18F = { airbag_driver: true, airbag_passenger: true, abs: true, stability_control: true, collision_mitigation: true, lane_assist: false, alloy_wheels: true, parking_sensors: true, keyless_entry: true, push_start: true, isofix: true, front_fog_lamps: true, leather_seats: OPTION };
const almeraN18 = {
  code: "N18",
  productionStart: 2020,
  productionEnd: null,
  bodyType: "sedan",
  grades: [
    { name: "VL", description: MY, variants: [{ ...n18, weightKg: 1090, tyreFront: "195/65R15", wheelSize: 15 }], features: { ...n18F, rear_camera: false, auto_air_conditioning: false } },
    { name: "VLP", description: MY, variants: [{ ...n18, weightKg: 1112, tyreFront: "205/55R16", wheelSize: 16 }], features: { ...n18F, airbag_side: true, airbag_curtain: true, rear_camera: true, auto_air_conditioning: true, blind_spot_monitor: false } },
    { name: "VLT", description: MY, variants: [{ ...n18, weightKg: 1114, tyreFront: "205/55R16", wheelSize: 16 }], features: { ...n18F, airbag_side: true, airbag_curtain: true, rear_camera: true, auto_air_conditioning: true, blind_spot_monitor: true, cruise_control: true } },
  ],
};

// ---------------------------------------------------------------- write
function put(file, base, gens) {
  const path = `${DIR}/${file}.json`;
  const doc = fs.existsSync(path) ? read(file) : base;
  for (const gen of gens) {
    const cur = doc.generations.find((g) => g.code === gen.code) ?? {};
    const keep = Object.fromEntries(["priceRange", "pros", "cons", "images"].map((k) => [k, cur[k]]).filter(([, v]) => v !== undefined));
    const keys = featureList(gen.grades);
    // Every grade lists every feature of its generation (null = not known)
    const grades = gen.grades.map((g) => ({ ...g, features: Object.fromEntries(keys.map((k) => [k.key, g.features[k.key] ?? null])) }));
    doc.generations = [...doc.generations.filter((g) => g.code !== gen.code), { ...gen, ...keep, features: keys, grades }];
  }
  doc.generations.sort((a, b) => (a.productionStart ?? 0) - (b.productionStart ?? 0));
  fs.writeFileSync(path, JSON.stringify(doc, null, 2) + "\n");
  console.log(`${file}: ${gens.map((g) => `${g.code} ${g.grades.length} grades`).join(", ")}`);
}

const base = (model, tagline) => ({ $schema: "./schema.json", brand: "Nissan", model, tagline, generations: [] });
put("nissan-pathfinder", base("Pathfinder", t("Spacious seven-seat family SUV", "ඉඩකඩ සහිත ආසන හතේ පවුලේ SUV රථය", "இடவசதியான ஏழு இருக்கை குடும்ப SUV")), [pathfinder]);
put("nissan-navara", base("Navara", t("Tough double-cab pickup truck", "ශක්තිමත් ද්විත්ව කැබ් පිකප් ට්‍රක් රථය", "உறுதியான டபுள் கேப் பிக்கப் டிரக்")), [navara]);
put("nissan-sentra", base("Sentra", t("Modern, safe compact sedan", "නවීන, ආරක්ෂිත සංයුක්ත සෙඩාන් රථය", "நவீன, பாதுகாப்பான சிறிய செடான்")), [sentra]);
put("nissan-almera", base("Almera", t("Economical, roomy small sedan", "ලාභදායී, ඉඩකඩ සහිත කුඩා සෙඩාන් රථය", "சிக்கனமான, இடவசதியான சிறிய செடான்")), [almeraN17, almeraN18]);
