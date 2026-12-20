/**
 * Research helper: the Nissan models in data/vehicle-specs/ built from
 * Carsensor catalogue pages (same format as toyota-models.mjs). Several pages
 * can make one generation; `prefix` then goes in front of their grade names.
 * `localName` is the name used in Sri Lanka (Sunny FB13–FB15).
 * `commons`: Wikimedia Commons category names for the photos (optional).
 */
const t = (en, si, ta) => ({ en, si, ta });
const nissan = { maker: "nissan", brand: "Nissan" };

export const MODELS = [
  // ---------------------------------------------------------------- Batch 1
  {
    ...nissan,
    file: "nissan-sunny",
    model: "Sunny",
    tagline: t("Simple, reliable family sedan", "සරල, විශ්වාසදායක පවුලේ සෙඩාන් රථය", "எளிமையான, நம்பகமான குடும்ப செடான்"),
    gens: [
      { code: "B13", src: ["sunny/F001"], bodyType: "sedan", localName: "FB13" },
      { code: "B14", src: ["sunny/F002"], bodyType: "sedan", localName: "FB14" },
      { code: "B15", src: ["sunny/F003"], bodyType: "sedan", localName: "FB15" },
    ],
  },
  {
    ...nissan,
    file: "nissan-sunny-truck",
    model: "Sunny Truck",
    tagline: t("Small, simple pickup truck", "කුඩා, සරල පිකප් ට්‍රක් රථය", "சிறிய, எளிமையான பிக்கப் டிரக்"),
    gens: [{ code: "B120", src: ["sunny_track/F002"], bodyType: "pickup", localName: "B122", commons: ["Nissan Sunny Truck", "Datsun Sunny Truck B120", "Datsun Sunny (B120) pickup truck"] }],
  },
  {
    ...nissan,
    file: "nissan-bluebird",
    model: "Bluebird",
    tagline: t("Comfortable mid-size sedan", "සුවපහසු මධ්‍යම ප්‍රමාණයේ සෙඩාන් රථය", "வசதியான நடுத்தர செடான்"),
    gens: [
      { code: "U12", src: ["bluebird/F001"], bodyType: "sedan" },
      { code: "U13", src: ["bluebird/F002"], bodyType: "sedan" },
      { code: "U14", src: ["bluebird/F003"], bodyType: "sedan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-bluebird-sylphy",
    model: "Bluebird Sylphy",
    tagline: t("Roomy, comfortable compact sedan", "ඉඩකඩ සහිත, සුවපහසු සංයුක්ත සෙඩාන් රථය", "இடவசதியான, வசதியான சிறிய செடான்"),
    aliases: ["Sylphy"],
    gens: [
      { code: "G10", src: ["bluebird_sylphy/F001"], bodyType: "sedan" },
      { code: "G11", src: ["bluebird_sylphy/F002"], bodyType: "sedan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-sylphy",
    model: "Sylphy",
    tagline: t("Spacious family sedan", "ඉඩකඩ සහිත පවුලේ සෙඩාන් රථය", "இடவசதியான குடும்ப செடான்"),
    aliases: ["Sentra"],
    gens: [{ code: "B17", src: ["sylphy/F001"], bodyType: "sedan" }],
  },
];

// ------------------------------------------------------------------ Batch 2
MODELS.push(
  {
    ...nissan,
    file: "nissan-pulsar",
    model: "Pulsar",
    tagline: t("Compact hatchback and sedan", "සංයුක්ත හැච්බැක් සහ සෙඩාන් රථය", "சிறிய ஹேட்ச்பேக் மற்றும் செடான்"),
    gens: [
      // N14: the hatchback page and the sedan page; doors tell the bodies apart
      { code: "N14", src: ["pulsar/F001", "pulsar_sedan/F001"], bodyType: "sedan" },
      // N15: the sedan and the Pulsar Serie hatchback ("Serie …" grades)
      { code: "N15", src: ["pulsar_sedan/F002", { s: "pulsar_serie/F001", prefix: "Serie" }], bodyType: "sedan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-presea",
    model: "Presea",
    tagline: t("Stylish four-door hardtop sedan", "අලංකාර දොර හතරේ හාඩ්ටොප් සෙඩාන් රථය", "அழகான நான்கு கதவு ஹார்ட்டாப் செடான்"),
    gens: [
      { code: "R10", src: ["presea/F001"], bodyType: "sedan" },
      { code: "R11", src: ["presea/F002"], bodyType: "sedan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-tiida",
    model: "Tiida",
    tagline: t("Roomy, comfortable hatchback", "ඉඩකඩ සහිත, සුවපහසු හැච්බැක් රථය", "இடவசதியான, வசதியான ஹேட்ச்பேக்"),
    aliases: ["Versa"],
    gens: [{ code: "C11", src: ["tida/F001"], bodyType: "hatchback" }],
  },
  {
    ...nissan,
    file: "nissan-tiida-latio",
    model: "Tiida Latio",
    tagline: t("Comfortable compact sedan", "සුවපහසු සංයුක්ත සෙඩාන් රථය", "வசதியான சிறிய செடான்"),
    aliases: ["Tiida", "Versa"],
    gens: [{ code: "C11", src: ["tida_latio/F001"], bodyType: "sedan", commons: ["Nissan Tiida (C11) sedan"] }],
  },
  {
    ...nissan,
    file: "nissan-latio",
    model: "Latio",
    tagline: t("Economical sedan, the Sunny N17", "ඉන්ධන පිරිමැසුම් සෙඩාන් රථය, සනී N17", "எரிபொருள் சிக்கனமான செடான், சன்னி N17"),
    aliases: ["Sunny", "Almera", "Versa"],
    gens: [{ code: "N17", src: ["latio/F001"], bodyType: "sedan" }],
  },
);

// ------------------------------------------------------------------ Batch 3
// Dayz / Roox second generation: Nissan's series code B40W / B40A (as Commons
// names it); its chassis codes B43W–B48W / B44A–B48A are listed on it.
MODELS.push(
  {
    ...nissan,
    file: "nissan-march",
    model: "March",
    tagline: t("Small, easy city car", "කුඩා, පහසු නගර රථය", "சிறிய, எளிதான நகர கார்"),
    aliases: ["Micra"],
    gens: [
      { code: "K10", src: ["march/F001"], bodyType: "hatchback" },
      { code: "K11", src: ["march/F002"], bodyType: "hatchback" },
      { code: "K12", src: ["march/F003"], bodyType: "hatchback" },
      { code: "K13", src: ["march/F004"], bodyType: "hatchback" },
    ],
  },
  {
    ...nissan,
    file: "nissan-note",
    model: "Note",
    tagline: t("Roomy compact hatchback, petrol and e-Power", "ඉඩකඩ සහිත සංයුක්ත හැච්බැක්, පෙට්‍රල් සහ e-Power", "இடவசதியான சிறிய ஹேட்ச்பேக், பெட்ரோல் மற்றும் e-Power"),
    gens: [
      { code: "E11", src: ["note/F001"], bodyType: "hatchback" },
      { code: "E12", src: ["note/F002"], bodyType: "hatchback" },
      { code: "E13", src: ["note/F003"], bodyType: "hatchback" },
    ],
  },
  {
    ...nissan,
    file: "nissan-note-aura",
    model: "Note Aura",
    tagline: t("Premium e-Power compact hatchback", "සුඛෝපභෝගී e-Power සංයුක්ත හැච්බැක්", "பிரீமியம் e-Power சிறிய ஹேட்ச்பேக்"),
    aliases: ["Note"],
    gens: [{ code: "FE13", src: ["noteaura/F001"], bodyType: "hatchback" }],
  },
  {
    ...nissan,
    file: "nissan-leaf",
    model: "Leaf",
    tagline: t("Fully electric family car", "සම්පූර්ණ විදුලි පවුලේ රථය", "முழு மின்சார குடும்ப கார்"),
    gens: [
      { code: "ZE0", src: ["leaf/F001"], bodyType: "hatchback" },
      { code: "ZE1", src: ["leaf/F002"], bodyType: "hatchback" },
      { code: "ZE2", src: ["leaf/F003"], bodyType: "suv" },
    ],
  },
  {
    ...nissan,
    file: "nissan-dayz",
    model: "Dayz",
    tagline: t("Economical kei hatchback", "ඉන්ධන පිරිමැසුම් කේ හැච්බැක්", "எரிபொருள் சிக்கனமான கெய் ஹேட்ச்பேக்"),
    gens: [
      { code: "B21W", src: ["dayz/F001"], bodyType: "hatchback" },
      { code: "B40W", src: ["dayz/F002"], bodyType: "hatchback" },
    ],
  },
  {
    ...nissan,
    file: "nissan-dayz-roox",
    model: "Dayz Roox",
    tagline: t("Tall kei car with sliding doors", "ලිස්සන දොරවල් සහිත උස කේ රථය", "சறுக்கும் கதவுகள் கொண்ட உயரமான கெய் கார்"),
    aliases: ["Roox"],
    gens: [{ code: "B21A", src: ["dayz_roox/F001"], bodyType: "minivan", commons: ["Nissan Dayz Roox"] }],
  },
  {
    ...nissan,
    file: "nissan-roox",
    model: "Roox",
    tagline: t("Tall kei car with sliding doors", "ලිස්සන දොරවල් සහිත උස කේ රථය", "சறுக்கும் கதவுகள் கொண்ட உயரமான கெய் கார்"),
    aliases: ["Dayz Roox"],
    gens: [
      { code: "ML21S", src: ["roox/F001"], bodyType: "minivan" },
      { code: "B40A", src: ["roox/F002"], bodyType: "minivan", commons: ["Nissan Roox (B40A)", "Nissan Roox Highway Star (B40A)"] },
      // Commons files the 2025 Roox as "BA2"
      { code: "BB1A", src: ["roox/F003"], bodyType: "minivan", commons: ["Nissan Roox (BA2)"] },
    ],
  },
);

// ------------------------------------------------------------------ Batch 4
MODELS.push(
  {
    ...nissan,
    file: "nissan-wingroad",
    model: "Wingroad",
    tagline: t("Practical family station wagon", "ප්‍රායෝගික පවුලේ ස්ටේෂන් වැගන් රථය", "நடைமுறையான குடும்ப ஸ்டேஷன் வேகன்"),
    gens: [
      { code: "Y10", src: ["wingroad/F001"], bodyType: "wagon" },
      { code: "Y11", src: ["wingroad/F002"], bodyType: "wagon" },
      { code: "Y12", src: ["wingroad/F003"], bodyType: "wagon" },
    ],
  },
  {
    ...nissan,
    file: "nissan-ad",
    model: "AD",
    tagline: t("Hard-working small van and wagon", "කාර්යක්ෂම කුඩා වෑන් සහ වැගන් රථය", "கடினமாக உழைக்கும் சிறிய வேன் மற்றும் வேகன்"),
    aliases: ["AD Van", "AD Wagon", "AD Expert", "NV150 AD"],
    gens: [
      // Y10: the van page and the AD Wagon page ("Wagon …" grades)
      { code: "Y10", src: ["ad_van/F001", { s: "ad_wagon/F001", prefix: "Wagon" }], bodyType: "van" },
      { code: "Y11", src: ["ad_van/F002"], bodyType: "van" },
      // Y12: AD, AD Expert ("Expert …" grades) and the 2016–2021 NV150 AD (same van, renamed)
      { code: "Y12", src: ["ad/F001", { s: "ad_expert/F001", prefix: "Expert" }, "nv150_ad/F001"], bodyType: "van" },
    ],
  },
  {
    ...nissan,
    file: "nissan-avenir",
    model: "Avenir",
    tagline: t("Comfortable mid-size station wagon", "සුවපහසු මධ්‍යම ප්‍රමාණයේ ස්ටේෂන් වැගන් රථය", "வசதியான நடுத்தர ஸ்டேஷன் வேகன்"),
    gens: [
      { code: "W10", src: ["avenir/F001"], bodyType: "wagon" },
      { code: "W11", src: ["avenir/F002"], bodyType: "wagon" },
    ],
  },
  {
    ...nissan,
    file: "nissan-primera",
    model: "Primera",
    tagline: t("Sharp-handling mid-size sedan and wagon", "හොඳින් හැසිරවිය හැකි මධ්‍යම ප්‍රමාණයේ සෙඩාන් සහ වැගන් රථය", "சிறப்பாக கையாளும் நடுத்தர செடான் மற்றும் வேகன்"),
    gens: [
      { code: "P10", src: ["primera/F001"], bodyType: "sedan" },
      // P11: sedan, wagon ("Wagon …") and the Primera Camino sedan ("Camino …")
      { code: "P11", src: ["primera/F002", { s: "primera_wgn/F001", prefix: "Wagon" }, { s: "primera_camino/F001", prefix: "Camino" }], bodyType: "sedan" },
      { code: "P12", src: ["primera/F003", { s: "primera_wgn/F002", prefix: "Wagon" }], bodyType: "sedan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-cefiro",
    model: "Cefiro",
    tagline: t("Smooth six-cylinder sedan", "සිලින්ඩර හයේ සුමට සෙඩාන් රථය", "மென்மையான ஆறு சிலிண்டர் செடான்"),
    gens: [
      { code: "A31", src: ["cefiro/F001"], bodyType: "sedan" },
      // A32: the sedan and the Cefiro Wagon ("Wagon …" grades)
      { code: "A32", src: ["cefiro/F002", { s: "cefiro_wgn/F001", prefix: "Wagon" }], bodyType: "sedan" },
      { code: "A33", src: ["cefiro/F003"], bodyType: "sedan" },
    ],
  },
);

// ------------------------------------------------------------------ Batch 5
// Cedric / Gloria Y31: the hardtop page and the sedan pages ("Sedan …"
// grades; the Y31 sedan was built until 2014, taxis included).
const y3x = (slug) => [
  { code: "Y31", src: [`${slug}/F001`, { s: `${slug}_sedan/F001`, prefix: "Sedan" }, { s: `${slug}_sedan/F002`, prefix: "Sedan" }], bodyType: "sedan" },
  { code: "Y32", src: [`${slug}/F002`], bodyType: "sedan" },
  { code: "Y33", src: [`${slug}/F003`], bodyType: "sedan" },
  { code: "Y34", src: [`${slug}/F004`], bodyType: "sedan" },
];
MODELS.push(
  {
    ...nissan,
    file: "nissan-laurel",
    model: "Laurel",
    tagline: t("Refined rear-wheel-drive sedan", "සුමට පසු රෝද ධාවන සෙඩාන් රථය", "மென்மையான பின்சக்கர இயக்க செடான்"),
    gens: [
      { code: "C33", src: ["laurel/F001"], bodyType: "sedan" },
      { code: "C34", src: ["laurel/F002"], bodyType: "sedan" },
      { code: "C35", src: ["laurel/F003"], bodyType: "sedan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-cedric",
    model: "Cedric",
    tagline: t("Large luxury sedan", "විශාල සුඛෝපභෝගී සෙඩාන් රථය", "பெரிய சொகுசு செடான்"),
    aliases: ["Gloria"],
    gens: y3x("cedric"),
  },
  {
    ...nissan,
    file: "nissan-gloria",
    model: "Gloria",
    tagline: t("Large luxury sedan", "විශාල සුඛෝපභෝගී සෙඩාන් රථය", "பெரிய சொகுசு செடான்"),
    aliases: ["Cedric"],
    gens: y3x("gloria"),
  },
  {
    ...nissan,
    file: "nissan-maxima",
    model: "Maxima",
    tagline: t("V6 front-wheel-drive sedan", "V6 ඉදිරි රෝද ධාවන සෙඩාන් රථය", "V6 முன்சக்கர இயக்க செடான்"),
    gens: [{ code: "J30", src: ["maxima/F001"], bodyType: "sedan" }],
  },
  {
    ...nissan,
    file: "nissan-teana",
    model: "Teana",
    tagline: t("Spacious, comfortable executive sedan", "ඉඩකඩ සහිත, සුවපහසු විධායක සෙඩාන් රථය", "இடவசதியான, வசதியான நிர்வாக செடான்"),
    aliases: ["Altima"],
    gens: [
      { code: "J31", src: ["teana/F001"], bodyType: "sedan" },
      { code: "J32", src: ["teana/F002"], bodyType: "sedan" },
      // The third Teana is L33 (sometimes called J33)
      { code: "L33", src: ["teana/F003"], bodyType: "sedan" },
    ],
  },
);

// ------------------------------------------------------------------ Batch 6
const coupe = (s) => ({ s, prefix: "Coupe" });
MODELS.push(
  {
    ...nissan,
    file: "nissan-skyline",
    model: "Skyline",
    tagline: t("Sporty rear-wheel-drive sedan and coupe", "ක්‍රීඩාමය පසු රෝද ධාවන සෙඩාන් සහ කූපේ රථය", "விளையாட்டு பின்சக்கர இயக்க செடான் மற்றும் கூபே"),
    gens: [
      // Each generation: the sedan page and the coupe page ("Coupe …" grades)
      { code: "R32", src: ["skyline/F001", coupe("skyline_coupe/F001")], bodyType: "sedan" },
      { code: "R33", src: ["skyline/F002", coupe("skyline_coupe/F002")], bodyType: "sedan" },
      { code: "R34", src: ["skyline/F003", coupe("skyline_coupe/F003")], bodyType: "sedan" },
      { code: "V35", src: ["skyline/F004", coupe("skyline_coupe/F004")], bodyType: "sedan" },
      // The V36 sedan was still sold next to the V37 (2014–): those trims are on the V37 page
      { code: "V36", src: ["skyline/F005", { s: "skyline/F006", chassis: /V36$/ }, coupe("skyline_coupe/F005")], bodyType: "sedan" },
      { code: "V37", src: [{ s: "skyline/F006", chassis: /V37$/ }], bodyType: "sedan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-silvia",
    model: "Silvia",
    tagline: t("Light rear-wheel-drive sports coupe", "සැහැල්ලු පසු රෝද ධාවන ක්‍රීඩා කූපේ රථය", "இலகுவான பின்சக்கர இயக்க ஸ்போர்ட்ஸ் கூபே"),
    gens: [
      { code: "S13", src: ["silvia/F001"], bodyType: "coupe" },
      { code: "S14", src: ["silvia/F002"], bodyType: "coupe" },
      { code: "S15", src: ["silvia/F003"], bodyType: "coupe" },
    ],
  },
  {
    ...nissan,
    file: "nissan-fairlady-z",
    model: "Fairlady Z",
    tagline: t("Classic Nissan sports car", "සම්භාව්‍ය නිසාන් ක්‍රීඩා රථය", "கிளாசிக் நிசான் ஸ்போர்ட்ஸ் கார்"),
    aliases: ["300ZX", "350Z", "370Z", "Nissan Z"],
    gens: [
      { code: "Z31", src: ["fairlady_z/F001"], bodyType: "coupe" },
      { code: "Z32", src: ["fairlady_z/F002"], bodyType: "coupe" },
      { code: "Z33", src: ["fairlady_z/F003"], bodyType: "coupe" },
      { code: "Z34", src: ["fairlady_z/F004"], bodyType: "coupe" },
      { code: "RZ34", src: ["fairlady_z/F005"], bodyType: "coupe" },
    ],
  },
);

// ------------------------------------------------------------------ Batch 7
MODELS.push(
  {
    ...nissan,
    file: "nissan-vanette",
    model: "Vanette",
    tagline: t("Practical cab-over van and minibus", "ප්‍රායෝගික කැබ්-ඕවර් වෑන් සහ කුඩා බස් රථය", "நடைமுறையான கேப்-ஓவர் வேன் மற்றும் மினிபஸ்"),
    aliases: ["Vanette Van", "Vanette Coach"],
    // Carsensor's first Vanette page mixes the last C22 Coach (VJC22, VUJC22 …)
    // with the Mazda Bongo-based S20 (SS28 / SS88); S21 = SK22 / SK82 / SKF2 / SKP2 (Bongo SK)
    gens: [
      { code: "C22", src: [{ s: "vanette/F001", chassis: /C22$/ }], bodyType: "van" },
      { code: "S20", src: [{ s: "vanette/F001", chassis: /^SS/ }], bodyType: "van" },
      { code: "S21", src: ["vanette/F002"], bodyType: "van" },
    ],
  },
  {
    ...nissan,
    file: "nissan-vanette-truck",
    model: "Vanette Truck",
    // The Vanette Truck is the Mazda Bongo Truck (SE / SK) sold by Nissan: photos of the twin
    tagline: t("Small cab-over truck", "කුඩා කැබ්-ඕවර් ට්‍රක් රථය", "சிறிய கேப்-ஓவர் டிரக்"),
    gens: [
      { code: "S20", src: ["vanette_track/F001"], bodyType: "pickup", commons: ["Mazda Bongo Truck (fourth generation)"] },
      { code: "S21", src: ["vanette_track/F002"], bodyType: "pickup", commons: ["Mazda Bongo Truck (fifth generation)"] },
    ],
  },
  {
    ...nissan,
    file: "nissan-nv200-vanette",
    model: "NV200 Vanette",
    tagline: t("Compact, roomy van and wagon", "සංයුක්ත, ඉඩකඩ සහිත වෑන් සහ වැගන් රථය", "சிறிய, இடவசதியான வேன் மற்றும் வேகன்"),
    aliases: ["NV200", "Vanette"],
    gens: [{ code: "M20", src: ["nv200_vanette/F001", { s: "nv200_vanette_van/F001", prefix: "Van" }], bodyType: "van", commons: ["Nissan NV200"] }],
  },
  {
    ...nissan,
    file: "nissan-largo",
    model: "Largo",
    tagline: t("Spacious family minivan", "ඉඩකඩ සහිත පවුලේ මිනිවෑන් රථය", "இடவசதியான குடும்ப மினிவேன்"),
    aliases: ["Vanette Largo"],
    gens: [
      { code: "GC22", src: ["vanette_largo/F001"], bodyType: "minivan" },
      { code: "W30", src: ["largo/F001"], bodyType: "minivan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-prairie",
    model: "Prairie",
    tagline: t("Roomy family wagon with sliding doors", "ලිස්සන දොරවල් සහිත ඉඩකඩ සහිත පවුලේ වැගන් රථය", "சறுக்கும் கதவுகளுடன் இடவசதியான குடும்ப வேகன்"),
    aliases: ["Prairie Joy", "Prairie Liberty", "Liberty"],
    gens: [
      // Prairie Joy (1995–1998) is the M11 after its facelift
      { code: "M11", src: ["prairie/F001", { s: "prairie_joy/F001", prefix: "Joy" }], bodyType: "minivan" },
      // Prairie Liberty (1998–2001) was renamed Liberty (2001–2004): the same M12
      { code: "M12", src: ["prairie_liberty/F001", { s: "liberty/F001", prefix: "Liberty" }], bodyType: "minivan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-lafesta",
    model: "Lafesta",
    tagline: t("Comfortable family minivan with seven seats", "ආසන හතක් සහිත සුවපහසු පවුලේ මිනිවෑන් රථය", "ஏழு இருக்கைகளுடன் வசதியான குடும்ப மினிவேன்"),
    aliases: ["Lafesta Highway Star"],
    gens: [
      { code: "B30", src: ["lafesta/F001"], bodyType: "minivan" },
      // Lafesta Highway Star (2011–2018) is the Mazda Premacy (CW) sold by Nissan
      { code: "B35", src: ["lafesta_highwaystar/F001"], bodyType: "minivan", commons: ["Nissan Lafesta Highway Star", "Mazda Premacy (CW)"] },
    ],
  },
);

// ------------------------------------------------------------------ Batch 8
MODELS.push(
  {
    ...nissan,
    file: "nissan-caravan",
    model: "Caravan",
    tagline: t("Large van and minibus for work and family", "වැඩට සහ පවුලට විශාල වෑන් සහ කුඩා බස් රථය", "வேலைக்கும் குடும்பத்திற்கும் பெரிய வேன் மற்றும் மினிபஸ்"),
    aliases: ["Urvan", "NV350 Caravan", "NV350"],
    gens: [
      { code: "E24", src: ["caravan/F001", { s: "caravan_coach/F001", prefix: "Coach" }], bodyType: "van" },
      { code: "E25", src: ["caravan/F002", { s: "caravan_coach/F002", prefix: "Coach" }], bodyType: "van" },
      // E26 was sold as NV350 Caravan (2012–2022), then renamed Caravan (2021–)
      {
        code: "E26",
        src: [
          "nv350_caravan/F001",
          "caravan/F003",
          { s: "nv350_caravan_wagon/F001", prefix: "Wagon" },
          { s: "caravan_wagon/F001", prefix: "Wagon" },
          { s: "nv350_caravan_migrobus/F001", prefix: "Microbus" },
        ],
        bodyType: "van",
      },
    ],
  },
  {
    ...nissan,
    file: "nissan-homy",
    model: "Homy",
    tagline: t("Large van and minibus, twin of the Caravan", "කැරවෑන් හා සමාන විශාල වෑන් සහ කුඩා බස් රථය", "கேரவனின் இரட்டையான பெரிய வேன் மற்றும் மினிபஸ்"),
    aliases: ["Caravan"],
    gens: [{ code: "E24", src: ["homy/F001", { s: "homy_coach/F001", prefix: "Coach" }], bodyType: "van" }],
  },
  {
    ...nissan,
    file: "nissan-serena",
    model: "Serena",
    tagline: t("Popular family minivan with sliding doors", "ලිස්සන දොරවල් සහිත ජනප්‍රිය පවුලේ මිනිවෑන් රථය", "சறுக்கும் கதவுகளுடன் பிரபலமான குடும்ப மினிவேன்"),
    aliases: ["Vanette Serena"],
    gens: [
      // C23 was first sold as Vanette Serena (1991–1994); Serena Cargo is its van
      { code: "C23", src: ["vanette_serena/F001", "serena/F001", { s: "serena_cargo/F001", prefix: "Cargo" }], bodyType: "minivan" },
      { code: "C24", src: ["serena/F002"], bodyType: "minivan" },
      { code: "C25", src: ["serena/F003"], bodyType: "minivan" },
      { code: "C26", src: ["serena/F004"], bodyType: "minivan" },
      { code: "C27", src: ["serena/F005"], bodyType: "minivan" },
      { code: "C28", src: ["serena/F006"], bodyType: "minivan" },
    ],
  },
);

// ------------------------------------------------------------------ Batch 9
MODELS.push(
  {
    ...nissan,
    file: "nissan-elgrand",
    model: "Elgrand",
    tagline: t("Large luxury minivan", "විශාල සුඛෝපභෝගී මිනිවෑන් රථය", "பெரிய சொகுசு மினிவேன்"),
    gens: [
      { code: "E50", src: ["elgrand/F001"], bodyType: "minivan" },
      { code: "E51", src: ["elgrand/F002"], bodyType: "minivan" },
      { code: "E52", src: ["elgrand/F003"], bodyType: "minivan" },
      { code: "E53", src: ["elgrand/F004"], bodyType: "minivan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-presage",
    model: "Presage",
    tagline: t("Comfortable seven-seat family minivan", "ආසන හතක් සහිත සුවපහසු පවුලේ මිනිවෑන් රථය", "ஏழு இருக்கைகளுடன் வசதியான குடும்ப மினிவேன்"),
    gens: [
      { code: "U30", src: ["presage/F001"], bodyType: "minivan" },
      { code: "U31", src: ["presage/F002"], bodyType: "minivan" },
    ],
  },
  {
    ...nissan,
    file: "nissan-bassara",
    model: "Bassara",
    // The Bassara is the upmarket twin of the Presage U30 (chassis JU30)
    tagline: t("Upmarket seven-seat minivan, twin of the Presage", "ප්‍රෙසාජ් හා සමාන උසස් ආසන හතක මිනිවෑන් රථය", "பிரசாஜின் இரட்டையான உயர்தர ஏழு இருக்கை மினிவேன்"),
    gens: [{ code: "U30", src: ["bassara/F001"], bodyType: "minivan", commons: ["Nissan Bassara", "Nissan Bassara Axis"] }],
  },
  {
    ...nissan,
    file: "nissan-patrol",
    model: "Patrol",
    // Sold in Japan as the Safari (Y60 1987–1997, Y61 1997–2007)
    tagline: t("Tough, large four-wheel-drive SUV", "ශක්තිමත්, විශාල සිව්රෝද ධාවන SUV රථය", "உறுதியான, பெரிய நான்கு சக்கர இயக்க SUV"),
    aliases: ["Safari"],
    gens: [
      { code: "Y60", src: ["safari/F001"], bodyType: "suv", commons: ["Nissan Patrol (Y60)", "Nissan Safari (Y60)"] },
      { code: "Y61", src: ["safari/F002"], bodyType: "suv", commons: ["Nissan Patrol (Y61)", "Nissan Safari (Y61)"] },
    ],
  },
);

// ----------------------------------------------------------------- Batch 10
MODELS.push(
  {
    ...nissan,
    file: "nissan-terrano",
    model: "Terrano",
    // WD21 and R50 are the Japanese Pathfinder; Terrano Regulus is the R50's long version
    tagline: t("Rugged four-wheel-drive SUV", "ශක්තිමත් සිව්රෝද ධාවන SUV රථය", "உறுதியான நான்கு சக்கர இயக்க SUV"),
    aliases: ["Terrano Regulus"],
    // A grade is the trim name only: gearbox and door versions are one grade
    mergeBody: true,
    gens: [
      { code: "WD21", src: ["terrano/F001"], bodyType: "suv", commons: ["Nissan Terrano (WD21)", "Nissan Pathfinder (WD21)"] },
      { code: "R50", src: ["terrano/F002", { s: "terrano_regulus/F001", prefix: "Regulus" }], bodyType: "suv", commons: ["Nissan Terrano (R50)", "Nissan Pathfinder (R50)", "Nissan Terrano Regulus"] },
    ],
  },
  {
    ...nissan,
    file: "nissan-x-trail",
    model: "X-Trail",
    tagline: t("Practical, capable family SUV", "ප්‍රායෝගික, හැකියාව ඇති පවුලේ SUV රථය", "நடைமுறையான, திறமையான குடும்ப SUV"),
    aliases: ["X Trail", "Xtrail"],
    gens: [
      { code: "T30", src: ["x-trail/F001"], bodyType: "suv" },
      // The T31 clean diesel (DNT31) was sold until 2015: Carsensor lists it on the T32 page
      { code: "T31", src: ["x-trail/F002", { s: "x-trail/F003", chassis: /T31$/ }], bodyType: "suv" },
      { code: "T32", src: [{ s: "x-trail/F003", chassis: /T32$/ }], bodyType: "suv" },
      { code: "T33", src: ["x-trail/F004"], bodyType: "suv" },
    ],
  },
  {
    ...nissan,
    file: "nissan-murano",
    model: "Murano",
    tagline: t("Stylish, comfortable large SUV", "විලාසිතාමය, සුවපහසු විශාල SUV රථය", "ஸ்டைலான, வசதியான பெரிய SUV"),
    gens: [
      { code: "Z50", src: ["murano/F001"], bodyType: "suv" },
      { code: "Z51", src: ["murano/F002"], bodyType: "suv" },
    ],
  },
  {
    ...nissan,
    file: "nissan-dualis",
    model: "Dualis",
    // The Dualis is the Japanese-market Qashqai (J10)
    tagline: t("Compact crossover SUV", "සංයුක්ත ක්‍රොස්ඕවර් SUV රථය", "சிறிய கிராஸ்ஓவர் SUV"),
    aliases: ["Qashqai"],
    gens: [{ code: "J10", src: ["dualis/F001"], bodyType: "suv", commons: ["Nissan Dualis", "Nissan Qashqai (J10)"] }],
  },
);

// ----------------------------------------------------------------- Batch 11
MODELS.push(
  {
    ...nissan,
    file: "nissan-juke",
    model: "Juke",
    mergeBody: true,
    tagline: t("Bold, compact crossover", "නිර්භීත පෙනුමක් ඇති සංයුක්ත ක්‍රොස්ඕවර් රථය", "தனித்துவமான தோற்றம் கொண்ட சிறிய கிராஸ்ஓவர்"),
    gens: [{ code: "F15", src: ["juke/F001"], bodyType: "suv", localName: "YF15", commons: ["Nissan Juke (F15)"] }],
  },
  {
    ...nissan,
    file: "nissan-kicks",
    model: "Kicks",
    // Carsensor's "kix" pages: F001 is the 2008–2012 Kix kei car (H59A, a Mitsubishi
    // Pajero Mini), not the Kicks, so only F002 (P15) and F003 (P16) are used
    mergeBody: true,
    // Every P15 is an e-POWER: Carsensor's "(e-POWER)" would be read as the name's English
    dropName: /\s*\(e-POWER\)/g,
    tagline: t("Compact e-POWER crossover", "සංයුක්ත e-POWER ක්‍රොස්ඕවර් රථය", "சிறிய e-POWER கிராஸ்ஓவர்"),
    gens: [
      { code: "P15", src: ["kix/F002"], bodyType: "suv", commons: ["Nissan Kicks (P15)"] },
      { code: "P16", src: ["kix/F003"], bodyType: "suv", commons: ["Nissan Kicks (P16)"] },
    ],
  },
  {
    ...nissan,
    file: "nissan-datsun",
    model: "Datsun",
    // The Japanese-market Nissan pickup (Navara / Frontier / Hardbody elsewhere)
    tagline: t("Tough, simple pickup truck", "ශක්තිමත්, සරල පිකප් ට්‍රක් රථය", "உறுதியான, எளிமையான பிக்கப் டிரக்"),
    aliases: ["Datsun Truck", "Datsun Pickup"],
    // A grade is the trim name only (the cab is in the name): gearbox versions are one grade
    mergeBody: true,
    gens: [
      { code: "D21", src: ["datsun/F001"], bodyType: "pickup", commons: ["Nissan D21", "Nissan Datsun (D21)", "Nissan Hardbody"] },
      { code: "D22", src: ["datsun/F002"], bodyType: "pickup", commons: ["Nissan D22", "Nissan Datsun (D22)"] },
    ],
  },
);
