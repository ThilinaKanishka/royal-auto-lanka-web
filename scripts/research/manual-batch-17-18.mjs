/**
 * Hand-entered generations not in the Japanese catalogue (batches 17 and 18).
 * Every value comes from the source named next to it; nothing is guessed, and
 * values the sources don't give are left out.
 *
 *   node scripts/research/manual-batch-17-18.mjs
 *
 * Adds (or replaces) the generations below in data/vehicle-specs/*.json,
 * keeping a generation's priceRange, pros, cons and images.
 */
import fs from "node:fs";

const DIR = "data/vehicle-specs";
const read = (f) => JSON.parse(fs.readFileSync(`${DIR}/${f}.json`, "utf8"));

// Feature labels: the same keys and translations as the existing Toyota files.
const LABELS = new Map();
for (const f of fs.readdirSync(DIR).filter((f) => f.startsWith("toyota-")))
  for (const g of JSON.parse(fs.readFileSync(`${DIR}/${f}`, "utf8")).generations)
    for (const x of g.features ?? []) if (!LABELS.has(x.key)) LABELS.set(x.key, x);
const featureList = (grades) => {
  const keys = [...new Set(grades.flatMap((g) => Object.keys(g.features ?? {})))];
  return [...LABELS.keys()].filter((k) => keys.includes(k)).map((k) => LABELS.get(k));
};

const AU = { en: "Australian-market grade", si: "ඕස්ට්‍රේලියානු වෙළඳපොළ ශ්‍රේණිය", ta: "ஆஸ்திரேலிய சந்தை கிரேடு" };
const MY = { en: "Malaysian-market grade", si: "මැලේසියානු වෙළඳපොළ ශ්‍රේණිය", ta: "மலேசிய சந்தை கிரேடு" };
const AIRBAGS = { airbag_driver: true, airbag_passenger: true, airbag_side: true, airbag_curtain: true };

// ---------------------------------------------------------------- Fortuner AN150
// Toyota Australia variants, CarExpert spec pages:
//   automatics: /toyota/fortuner/2021/{gx,gxl,crusade}/features-and-specs (2020 facelift, latest year with variant data)
//   GX manual: /toyota/fortuner/2015-gx-2-8l-suv-4x4-diesel-manual-jokks5m820151020 (only manual found)
const ftEng = { engineCode: "1GD-FTV", engineCc: 2755, fuelType: "diesel", driveType: "4wd", seats: 7 };
const ftDim = (h) => ({ lengthMm: 4795, widthMm: 1855, heightMm: h, wheelbaseMm: 2745 });
const ftAuto = { ...ftEng, transmission: "automatic", powerKw: 150, torqueNm: 500 };
const fortuner = {
  code: "AN150",
  productionStart: 2015,
  productionEnd: null,
  bodyType: "suv",
  grades: [
    {
      name: "GX 4WD (6AT)",
      description: AU,
      variants: [{ ...ftAuto, weightKg: 2130, dimensions: ftDim(1790) }],
      features: { ...AIRBAGS, collision_mitigation: true, auto_air_conditioning: false, alloy_wheels: true, rear_camera: true, cruise_control: true, adaptive_cruise: true, leather_seats: false },
    },
    {
      name: "GX 4WD (6MT)",
      description: AU,
      variants: [{ ...ftEng, transmission: "manual", powerKw: 130, torqueNm: 420, weightKg: 2125, dimensions: ftDim(1790) }],
      features: { ...AIRBAGS, auto_air_conditioning: false, alloy_wheels: false, rear_camera: true, leather_seats: false },
    },
    {
      name: "GXL 4WD",
      description: AU,
      variants: [{ ...ftAuto, weightKg: 2125, dimensions: ftDim(1835) }],
      features: { ...AIRBAGS, collision_mitigation: true, downhill_assist: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, cruise_control: true, adaptive_cruise: true, leather_seats: false, alloy_wheels: true, navigation: true, rear_camera: true },
    },
    {
      name: "Crusade 4WD",
      description: AU,
      variants: [{ ...ftAuto, weightKg: 2155, dimensions: ftDim(1835) }],
      features: { ...AIRBAGS, collision_mitigation: true, downhill_assist: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, cruise_control: true, adaptive_cruise: true, leather_seats: true, alloy_wheels: true, navigation: true, rear_camera: true },
    },
  ],
};

// ---------------------------------------------------------------- RAV4 XA40
// Toyota Australia variants, 2018 model year (the last), CarExpert:
//   /toyota/rav4/2018/{gx,gxl,cruiser}/features-and-specs
const r20 = { engineCode: "3ZR-FE", engineCc: 1987, fuelType: "petrol", driveType: "2wd", powerKw: 107, torqueNm: 187, seats: 5 };
const r25 = { engineCode: "2AR-FE", engineCc: 2494, fuelType: "petrol", driveType: "4wd", powerKw: 132, torqueNm: 233, transmission: "automatic", seats: 5 };
const r22 = { engineCode: "2AD-FTV", engineCc: 2231, fuelType: "diesel", driveType: "4wd", powerKw: 110, torqueNm: 340, seats: 5 };
const rDim = (h) => ({ lengthMm: 4605, widthMm: 1845, heightMm: h, wheelbaseMm: 2660 });
const rBase = { ...AIRBAGS, collision_mitigation: true, lane_assist: true, navigation: true, rear_camera: true, cruise_control: true, adaptive_cruise: true };
const gx = { ...rBase, auto_air_conditioning: false, alloy_wheels: false, leather_seats: false };
const gxl = { ...rBase, blind_spot_monitor: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, alloy_wheels: true, leather_seats: false };
const cruiser = { ...gxl, leather_seats: true, sunroof: true };
const awd = { downhill_assist: true, center_diff_lock: true };
const rav4 = {
  code: "XA40",
  productionStart: 2013,
  productionEnd: 2018,
  bodyType: "suv",
  grades: [
    { name: "2.0 GX (6MT)", description: AU, variants: [{ ...r20, transmission: "manual", weightKg: 1465, dimensions: rDim(1685) }], features: gx },
    { name: "2.0 GX (CVT)", description: AU, variants: [{ ...r20, transmission: "cvt", weightKg: 1500, dimensions: rDim(1685) }], features: gx },
    { name: "2.5 GX 4WD", description: AU, variants: [{ ...r25, weightKg: 1590, dimensions: rDim(1685) }], features: { ...gx, ...awd } },
    { name: "2.2 GX Diesel Turbo 4WD (6MT)", description: AU, variants: [{ ...r22, transmission: "manual", weightKg: 1620, dimensions: rDim(1685) }], features: { ...gx, ...awd } },
    { name: "2.2 GX Diesel Turbo 4WD (6AT)", description: AU, variants: [{ ...r22, transmission: "automatic", weightKg: 1630, dimensions: rDim(1685) }], features: { ...gx, ...awd } },
    { name: "2.0 GXL", description: AU, variants: [{ ...r20, transmission: "cvt", weightKg: 1510, dimensions: rDim(1715) }], features: gxl },
    { name: "2.5 GXL 4WD", description: AU, variants: [{ ...r25, weightKg: 1600, dimensions: rDim(1715) }], features: { ...gxl, ...awd } },
    { name: "2.2 GXL Diesel Turbo 4WD", description: AU, variants: [{ ...r22, transmission: "automatic", weightKg: 1635, dimensions: rDim(1715) }], features: { ...gxl, ...awd } },
    { name: "2.5 Cruiser 4WD", description: AU, variants: [{ ...r25, weightKg: 1600, dimensions: rDim(1715) }], features: { ...cruiser, ...awd } },
    { name: "2.2 Cruiser Diesel Turbo 4WD", description: AU, variants: [{ ...r22, transmission: "automatic", weightKg: 1635, dimensions: rDim(1715) }], features: { ...cruiser, ...awd } },
  ],
};

// ---------------------------------------------------------------- Rush F800
// UMW Toyota Malaysia, paultan.org research pages /research/toyota/rush/f800/1.5{g,s}-at-2023/
// (same values as 2018 and 2020); engine code and 105 PS from the 2018 launch
// article (paultan.org/2018/10/18/2018-toyota-rush-launched-in-malaysia/).
const rush = { engineCode: "2NR-VE", engineCc: 1496, fuelType: "petrol", transmission: "automatic", driveType: "2wd", powerKw: 77.2, torqueNm: 136, seats: 7, dimensions: { lengthMm: 4435, widthMm: 1695, heightMm: 1705, wheelbaseMm: 2685 } };
const rushF = { ...AIRBAGS, abs: true, brake_assist: true, stability_control: true, traction_control: true, isofix: true, lane_assist: false, blind_spot_monitor: true, keyless_entry: true, push_start: true, power_windows: true, auto_air_conditioning: true, alloy_wheels: true, third_row_seats: true, rear_camera: true, parking_sensors: true, idle_stop: true };
const rushGen = {
  code: "F800",
  productionStart: 2018,
  productionEnd: null,
  bodyType: "suv",
  grades: [
    { name: "G", description: MY, variants: [{ ...rush, weightKg: 1305 }], features: { ...rushF, collision_mitigation: false, leather_seats: false, front_fog_lamps: false } },
    { name: "S", description: MY, variants: [{ ...rush, weightKg: 1300 }], features: { ...rushF, collision_mitigation: true, leather_seats: true, front_fog_lamps: true } },
  ],
};

// ---------------------------------------------------------------- write
const TAGLINE_FORTUNER = { en: "Tough seven-seat SUV built on the Hilux", si: "Hilux මත පදනම් වූ ශක්තිමත් ආසන හතේ SUV රථය", ta: "Hilux அடிப்படையிலான உறுதியான ஏழு இருக்கை SUV" };

function put(file, gen, order, base) {
  const path = `${DIR}/${file}.json`;
  const doc = fs.existsSync(path) ? read(file) : base;
  const cur = doc.generations.find((g) => g.code === gen.code) ?? {};
  const keep = Object.fromEntries(["priceRange", "pros", "cons", "images"].map((k) => [k, cur[k]]).filter(([, v]) => v !== undefined));
  const out = { ...gen, ...keep, features: featureList(gen.grades) };
  doc.generations = [...doc.generations.filter((g) => g.code !== gen.code), out].sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code));
  fs.writeFileSync(path, JSON.stringify(doc, null, 2) + "\n");
  console.log(`${file}: ${gen.code} ${gen.grades.length} grades`);
}

const only = process.argv[2];
if (!only || only === "17") {
  put("toyota-fortuner", fortuner, ["AN50", "AN150"], { $schema: "./schema.json", brand: "Toyota", model: "Fortuner", tagline: TAGLINE_FORTUNER, generations: [] });
  put("toyota-rav4", rav4, ["XA10", "XA20", "XA30", "XA40", "XA50", "XA60"]);
}
if (!only || only === "18") put("toyota-rush", rushGen, ["J200", "F800"]);
