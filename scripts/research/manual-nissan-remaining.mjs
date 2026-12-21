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

// ======================================================== batch 2
// Only values CarExpert prints in a grade page's spec blocks are used; where the
// page was too long to be read whole, the unread part's values are left out.
// CarExpert doesn't separate standard and optional equipment: a feature is set
// when the grade's page lists it, false only where the page states the opposite
// (cloth seats, manual seat, manual air conditioning). Kerb weights are left out
// where the page gives several without saying which version each belongs to.
// Years: auto-data.net generation listings (/en/nissan-qashqai-model-90,
// /en/nissan-navara-model-109, /en/nissan-pathfinder-model-124).

// ------------------------------------------------------------ Qashqai J11
// auto-data: Qashqai II (J11) 2013–2019, facelift 2017–2021. Grades: CarExpert
// (Australia) range pages /nissan/qashqai/{2014,2017,2018,2019,2020}: 2014 ST, TS, Ti,
// TL; 2017 N-SPORT; 2018 ST, ST-L, N-TEC, Ti; 2019 ST+; 2020 ST, ST+, ST-L, N-SPORT,
// Midnight Edition, Ti. Grade pages /nissan/qashqai/<year>/<grade>/features-and-specs:
// 2020 st, st-l, n-sport, midnight-edition, ti; 2018 n-tec; 2014 ts, tl. The 2020 ST
// page could only be read in part (engine, size, tyres, boot): its equipment is left
// out. The ST+ pages (2019, 2020) list no configuration: no values.
const j11 = { engineCode: "MR20", engineCc: 1997, fuelType: "petrol", transmission: "cvt", driveType: "2wd", powerKw: 106, torqueNm: 200, bootL: 430, dimensions: { lengthMm: 4394, widthMm: 1806, heightMm: 1595, wheelbaseMm: 2646 } };
const j11D = { engineCode: "R9M", engineCc: 1598, fuelType: "diesel", transmission: "cvt", driveType: "2wd", powerKw: 96, torqueNm: 320, seats: 5, bootL: 430, dimensions: { lengthMm: 4377, widthMm: 1806, heightMm: 1595, wheelbaseMm: 2646 } };
const j11Mid = { ...AIRBAGS, collision_mitigation: true, blind_spot_monitor: true, rear_camera: true, parking_sensors: true, keyless_entry: true, push_start: true, auto_air_conditioning: false, alloy_wheels: true, leather_seats: false, power_driver_seat: true, front_seat_heaters: true, navigation: true, auto_high_beam: true };
const qashqaiJ11 = {
  code: "J11",
  productionStart: 2013,
  productionEnd: 2021,
  bodyType: "suv",
  grades: [
    { name: "ST", description: AU, variants: [{ ...j11, tyreFront: "215/60R17", wheelSize: 17 }], features: { alloy_wheels: true } },
    { name: "ST+", description: AU, variants: [{ fuelType: "petrol" }], features: {} },
    { name: "ST-L", description: AU, variants: [{ ...j11, seats: 5, weightKg: 1392, tyreFront: "215/55R18", wheelSize: 18 }], features: j11Mid },
    { name: "N-SPORT", description: AU, variants: [{ ...j11, seats: 5, weightKg: 1392, tyreFront: "225/45R19", wheelSize: 19 }], features: j11Mid },
    { name: "Midnight Edition", description: AU, variants: [{ ...j11, seats: 5, weightKg: 1392, tyreFront: "215/45R19", wheelSize: 19 }], features: { ...j11Mid, leather_seats: null, power_driver_seat: false, front_seat_heaters: null } },
    { name: "N-TEC", description: AU, variants: [{ ...j11, seats: 5, weightKg: 1429, tyreFront: "225/45R19", wheelSize: 19 }], features: j11Mid },
    { name: "Ti", description: AU, variants: [{ ...j11, seats: 5, weightKg: 1429, tyreFront: "225/45R19", wheelSize: 19 }], features: { ...j11Mid, lane_assist: true, adaptive_cruise: true, auto_air_conditioning: true, leather_seats: true } },
    { name: "TS", description: AU, variants: [{ ...j11D, weightKg: 1588, tyreFront: "215/60R17", wheelSize: 17 }], features: { ...AIRBAGS, rear_camera: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, alloy_wheels: true, leather_seats: false, power_driver_seat: false } },
    { name: "TL", description: AU, variants: [{ ...j11D, weightKg: 1637, tyreFront: "225/45R19", wheelSize: 19 }], features: { ...j11Mid, auto_air_conditioning: true, leather_seats: true } },
  ],
};

// ------------------------------------------------------------ Qashqai J12
// auto-data: Qashqai III (J12) 2021–2024, facelift 2024–. Grades: CarExpert range pages
// /nissan/qashqai/{2022..2026}: 2022–2024 ST, ST+, ST-L, Ti; 2025 ST, ST-L, Ti, Ti-L,
// N-Design; 2026 ST-L, Ti, Ti-L, N-Design. Petrol grade pages: 2025 st, 2023 st-l,
// 2023 ti (HR13 1.3 turbo, CVT). The 2026 st-l, ti, ti-l and n-design pages are the
// KR15 1.5 "Electric Hybrid" (e-POWER) with a 1-speed automatic; its electric motor
// (139.7 kW, 330 Nm on the pages) drives the wheels, the engine (151 kW, 311 Nm as
// printed) charges it, so the motor's figures are used. The 2025 ST-L page is still
// the HR13 petrol. ST+ pages (2022–2024) list no configuration: no values.
// The Ti-L page's leather trim came only from the unread part: left out.
const j12P = { engineCode: "HR13", engineCc: 1332, fuelType: "petrol", transmission: "cvt", driveType: "2wd", powerKw: 110, torqueNm: 250, seats: 5 };
const j12E = { engineCode: "KR15", engineCc: 1497, fuelType: "hybrid", transmission: "automatic", driveType: "2wd", powerKw: 139.7, torqueNm: 330, seats: 5 };
const j12Dim = { dimensions: { lengthMm: 4425, widthMm: 1835, heightMm: 1625, wheelbaseMm: 2665 } };
const j12F = { ...AIRBAGS, collision_mitigation: true, lane_assist: true, adaptive_cruise: true, rear_camera: true, parking_sensors: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, alloy_wheels: true, auto_high_beam: true };
const j12Top = { ...j12F, leather_seats: true, power_driver_seat: true, front_seat_heaters: true };
const qashqaiJ12 = {
  code: "J12",
  productionStart: 2021,
  productionEnd: null,
  bodyType: "suv",
  grades: [
    { name: "ST", description: AU, variants: [{ ...j12P, ...j12Dim, weightKg: 1454, tyreFront: "215/65R17", wheelSize: 17, bootL: 504 }], features: { ...j12F, leather_seats: false, front_seat_heaters: false } },
    { name: "ST+", description: AU, variants: [{ fuelType: "petrol" }], features: {} },
    { name: "ST-L", description: AU, variants: [{ ...j12P, ...j12Dim, weightKg: 1482, tyreFront: "235/50R19", wheelSize: 19, bootL: 429 }], features: { ...j12F, leather_seats: false, power_driver_seat: true, front_seat_heaters: true, navigation: true } },
    { name: "Ti", description: AU, variants: [{ ...j12P, ...j12Dim, weightKg: 1524, tyreFront: "235/50R19", wheelSize: 19, bootL: 418 }], features: { ...j12Top, navigation: true, parking_assist: true } },
    { name: "ST-L e-POWER", description: AU, variants: [{ ...j12E, ...j12Dim, weightKg: 1710, tyreFront: "235/55R18", wheelSize: 18, bootL: 504 }], features: { ...j12F, leather_seats: false, power_driver_seat: false, front_seat_heaters: false } },
    { name: "Ti e-POWER", description: AU, variants: [{ ...j12E, ...j12Dim, weightKg: 1731, tyreFront: "235/50R19", wheelSize: 19, bootL: 504 }], features: j12Top },
    { name: "Ti-L e-POWER", description: AU, variants: [{ ...j12E, ...j12Dim, weightKg: 1735, tyreFront: "235/45R20", wheelSize: 20, bootL: 452 }], features: { ...j12Top, leather_seats: null, sunroof: true } },
    { name: "N-Design e-POWER", description: AU, variants: [{ ...j12E, ...j12Dim, weightKg: 1752, tyreFront: "235/45R20", wheelSize: 20, bootL: 404 }], features: { ...j12Top, sunroof: true } },
  ],
};

// -------------------------------------------------------------- Navara D40
// auto-data: Navara III (D40) 2005–2007, facelift 2010–2015. Grades: CarExpert range
// pages /nissan/navara/{2009..2015}: 2009 RX, ST-X; 2010 RX, ST, ST-X, Titanium Edition,
// ST-X Premium; 2012 RX, ST, ST-X, ST Titanium, 25th Anniversary, ST-X Blackline Edition;
// 2014 Silverline. Grade pages /nissan/navara/<year>/<grade>/features-and-specs:
// 2012 rx, st, st-x (read only in part: engines and drive), 2010 st-x-premium,
// titanium-edition; 2012 st-titanium, 25th-anniversary, st-x-blackline-edition;
// 2014 silverline. The ST-X came with the YD25 2.5 (126 kW, 403 Nm) or the 3.0 V6
// (2991 cc, 170 kW, 550 Nm, 7-speed automatic): the V6 is a separate grade like the
// other engine versions in these files. RX and ST list two YD25 outputs without
// saying which version has which: left out. Where a 2.5 came as manual and
// automatic, "automatic" is kept. Dual-cab dimensions.
const d25 = { engineCode: "YD25", engineCc: 2488, fuelType: "diesel", transmission: "automatic", driveType: "4wd" };
const d30 = { engineCc: 2991, fuelType: "diesel", transmission: "automatic", driveType: "4wd", powerKw: 170, torqueNm: 550, seats: 5 };
const dDim = (l, w, h) => ({ dimensions: { lengthMm: l, widthMm: w, heightMm: h, wheelbaseMm: 3200 } });
const d17 = { tyreFront: "255/65R17", wheelSize: 17 };
const dBasic = { alloy_wheels: true, leather_seats: false, power_driver_seat: false };
const navaraD40 = {
  code: "D40",
  productionStart: 2005,
  productionEnd: 2015,
  bodyType: "pickup",
  grades: [
    { name: "RX", description: AU, variants: ["2wd", "4wd"].map((d) => ({ name: d.toUpperCase(), ...d25, transmission: null, driveType: d })), features: {} },
    { name: "ST", description: AU, variants: ["2wd", "4wd"].map((d) => ({ name: d.toUpperCase(), engineCc: 2488, fuelType: "diesel", driveType: d })), features: {} },
    { name: "ST-X 4WD", description: AU, variants: [{ ...d25, powerKw: 126, torqueNm: 403 }], features: {} },
    { name: "ST-X V6 4WD", description: AU, variants: [{ ...d30 }], features: {} },
    { name: "ST-X Premium 4WD", description: AU, variants: [{ ...d30, ...dDim(5296, 1848, 1905), ...d17 }], features: { ...AIRBAGS, rear_camera: true, auto_air_conditioning: true, alloy_wheels: true, leather_seats: true, power_driver_seat: true, front_seat_heaters: true, navigation: true } },
    { name: "Titanium Edition 4WD", description: AU, variants: [{ ...d25, powerKw: 126, torqueNm: 403, seats: 5, ...dDim(5220, 1850, 1779), ...d17 }], features: { airbag_driver: true, airbag_passenger: true, ...dBasic } },
    { name: "ST Titanium 4WD", description: AU, variants: [{ ...d25, powerKw: 140, torqueNm: 450, seats: 5, ...dDim(5296, 1848, 1795), ...d17 }], features: { ...AIRBAGS, rear_camera: true, auto_air_conditioning: true, alloy_wheels: true, leather_seats: true, power_driver_seat: true, front_seat_heaters: true, navigation: true, sunroof: true } },
    { name: "25th Anniversary 4WD", description: AU, variants: [{ ...d25, powerKw: 140, torqueNm: 450, seats: 5, ...dDim(5296, 1848, 1795), ...d17 }], features: { ...AIRBAGS, auto_air_conditioning: true, ...dBasic } },
    { name: "ST-X Blackline Edition 4WD", description: AU, variants: [{ ...d30, ...dDim(5296, 1848, 1795), ...d17 }], features: { ...AIRBAGS, rear_camera: true, auto_air_conditioning: true, navigation: true, ...dBasic } },
    { name: "Silverline 4WD", description: AU, variants: [{ ...d25, powerKw: 126, torqueNm: 403, seats: 5, ...dDim(5125, 1850, 1780), tyreFront: "255/70R16", wheelSize: 16 }], features: { airbag_driver: true, airbag_passenger: true, auto_air_conditioning: false, ...dBasic } },
  ],
};

// ---------------------------------------------------------- Pathfinder R51
// auto-data: Pathfinder III 2004–2010, facelift 2010–2013. Grades: CarExpert range pages
// /nissan/pathfinder/2008 (ST, Titanium Edition, ST-L, Ti) and /2010 (Adventure, ST,
// ST-L, Ti); "All variants feature 4x4". Grade pages /nissan/pathfinder/<year>/<grade>/
// features-and-specs: 2010 adventure, st, st-l, ti; 2008 titanium-edition. The ST,
// ST-L and Ti pages could only be read in part (engines, size, tyres, descent
// control): their other equipment and kerb weights are left out. The Ti also came
// with the V9X 3.0 V6 diesel (7-speed automatic): a separate grade. The 4.0 V6
// petrol named on the 2008 range page is on no grade page: left out.
const r25 = { engineCode: "YD25", engineCc: 2488, fuelType: "diesel", transmission: "automatic", driveType: "4wd", powerKw: 140, torqueNm: 450, seats: 7 };
const rDim = (h) => ({ dimensions: { lengthMm: 4813, widthMm: 1848, heightMm: h, wheelbaseMm: 2853 } });
const r17 = { tyreFront: "255/65R17", wheelSize: 17 };
const pathfinderR51 = {
  code: "R51",
  productionStart: 2004,
  productionEnd: 2013,
  bodyType: "suv",
  grades: [
    { name: "ST", description: AU, variants: [{ ...r25, ...rDim(1770), tyreFront: "255/70R16", wheelSize: 16 }], features: { alloy_wheels: true, downhill_assist: true } },
    { name: "ST-L", description: AU, variants: [{ ...r25, ...rDim(1781), ...r17 }], features: { alloy_wheels: true, downhill_assist: true } },
    { name: "Ti", description: AU, variants: [{ ...r25, ...rDim(1781), ...r17 }], features: { alloy_wheels: true, downhill_assist: true } },
    { name: "Ti V6", description: AU, variants: [{ engineCode: "V9X", engineCc: 2991, fuelType: "diesel", transmission: "automatic", driveType: "4wd", powerKw: 170, torqueNm: 550, seats: 7, dimensions: { lengthMm: 4813, widthMm: 1848, wheelbaseMm: 2853 }, ...r17 }], features: { alloy_wheels: true, downhill_assist: true } },
    { name: "Adventure", description: AU, variants: [{ ...r25, ...rDim(1781), ...r17 }], features: { ...AIRBAGS, parking_sensors: true, keyless_entry: true, push_start: true, auto_air_conditioning: true, alloy_wheels: true, leather_seats: true, power_driver_seat: true, front_seat_heaters: true, navigation: true, third_row_seats: true, downhill_assist: true } },
    { name: "Titanium Edition", description: AU, variants: [{ ...r25, powerKw: 126, torqueNm: 403, dimensions: { lengthMm: 4740, widthMm: 1850, heightMm: 1865, wheelbaseMm: 2850 }, ...r17 }], features: { ...AIRBAGS, auto_air_conditioning: true, alloy_wheels: true, leather_seats: true, power_driver_seat: true, front_seat_heaters: true, third_row_seats: true, downhill_assist: true } },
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
put("nissan-dualis", [qashqaiJ11, qashqaiJ12]);
put("nissan-navara", [navaraD40]);
put("nissan-pathfinder", [pathfinderR51]);
