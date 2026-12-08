/**
 * Research helper: the Toyota models in data/vehicle-specs/ built from
 * Carsensor catalogue pages, with the Carsensor pages ("slug/F00x") that make
 * up each generation. Several pages can make one generation (e.g. Hiace van,
 * wagon and commuter); `prefix` then goes in front of their grade names.
 * `commons`: Wikimedia Commons category names for the photos (optional).
 */
const t = (en, si, ta) => ({ en, si, ta });

export const MODELS = [
  // ---------------------------------------------------------------- Batch 1
  {
    file: "toyota-starlet",
    model: "Starlet",
    tagline: t("Small, light hatchback", "කුඩා, සැහැල්ලු හැච්බැක් රථය", "சிறிய, இலகுவான ஹேட்ச்பேக்"),
    gens: [
      { code: "P80", src: ["starlet/F001"], bodyType: "hatchback", commons: ["Toyota Starlet P80"] },
      { code: "P90", src: ["starlet/F002"], bodyType: "hatchback", commons: ["Toyota Starlet P90"] },
    ],
  },
  {
    file: "toyota-corolla",
    model: "Corolla",
    tagline: t("Reliable family sedan", "විශ්වාසදායක පවුලේ සෙඩාන් රථය", "நம்பகமான குடும்ப செடான்"),
    gens: [
      { code: "E90", src: ["corolla/F001"], bodyType: "sedan", localName: "AE91" },
      { code: "E100", src: ["corolla/F002"], bodyType: "sedan", localName: "AE100" },
      { code: "E110", src: ["corolla/F003"], bodyType: "sedan", localName: "AE110" },
      { code: "E120", src: ["corolla/F004"], bodyType: "sedan", localName: "NZE121" },
      { code: "E210", src: ["corolla/F005"], bodyType: "sedan" },
    ],
  },
  {
    file: "toyota-corolla-axio",
    model: "Corolla Axio",
    tagline: t("Compact sedan, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් සංයුක්ත සෙඩාන් රථය", "பெட்ரோல் அல்லது ஹைப்ரிட் சிறிய செடான்"),
    aliases: ["Corolla"],
    gens: [
      { code: "E140", src: ["corolla_axio/F001"], bodyType: "sedan", commons: ["Toyota Corolla Axio (E140)"] },
      { code: "E160", src: ["corolla_axio/F002"], bodyType: "sedan", commons: ["Toyota Corolla Axio (E160)"] },
    ],
  },
  {
    file: "toyota-corolla-fielder",
    model: "Corolla Fielder",
    tagline: t("Practical station wagon, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් ප්‍රායෝගික ස්ටේෂන් වැගන් රථය", "பெட்ரோல் அல்லது ஹைப்ரிட் நடைமுறை ஸ்டேஷன் வேகன்"),
    gens: [
      { code: "E120", src: ["corolla_sielder/F001"], bodyType: "wagon" },
      { code: "E140", src: ["corolla_sielder/F002"], bodyType: "wagon" },
      { code: "E160", src: ["corolla_sielder/F003"], bodyType: "wagon" },
    ],
  },
  {
    file: "toyota-sprinter",
    model: "Sprinter",
    tagline: t("Corolla's twin family sedan", "කොරොලා හා සමාන පවුලේ සෙඩාන් රථය", "கொரோலாவின் இரட்டை குடும்ப செடான்"),
    gens: [
      { code: "E100", src: ["sprinter/F001"], bodyType: "sedan", localName: "AE100" },
      { code: "E110", src: ["sprinter/F002"], bodyType: "sedan", localName: "AE110" },
    ],
  },
];

// ------------------------------------------------------------------ Batch 2
MODELS.push(
  {
    file: "toyota-carina",
    model: "Carina",
    tagline: t("Comfortable mid-size sedan", "සුවපහසු මධ්‍යම ප්‍රමාණයේ සෙඩාන් රථය", "வசதியான நடுத்தர செடான்"),
    gens: [
      { code: "T170", src: ["carina/F001"], bodyType: "sedan" },
      { code: "T190", src: ["carina/F002"], bodyType: "sedan" },
      { code: "T210", src: ["carina/F003"], bodyType: "sedan" },
    ],
  },
  {
    file: "toyota-corona",
    model: "Corona",
    tagline: t("Classic mid-size family sedan", "සම්භාව්‍ය මධ්‍යම ප්‍රමාණයේ පවුලේ සෙඩාන් රථය", "பாரம்பரிய நடுத்தர குடும்ப செடான்"),
    gens: [
      { code: "T170", src: ["corona/F001"], bodyType: "sedan" },
      { code: "T190", src: ["corona/F002"], bodyType: "sedan" },
    ],
  },
  {
    file: "toyota-premio",
    model: "Premio",
    tagline: t("Spacious, comfortable sedan", "ඉඩකඩ සහිත, සුවපහසු සෙඩාන් රථය", "விசாலமான, வசதியான செடான்"),
    gens: [
      { code: "T210", src: ["corona_premio/F001"], bodyType: "sedan", localName: "Corona Premio", commons: ["Toyota Corona Premio"] },
      { code: "T240", src: ["premio/F001"], bodyType: "sedan" },
      { code: "T260", src: ["premio/F002"], bodyType: "sedan" },
    ],
  },
  {
    file: "toyota-allion",
    model: "Allion",
    tagline: t("Compact, sporty-looking sedan", "සංයුක්ත, ක්‍රීඩාමය පෙනුමක් ඇති සෙඩාන් රථය", "சிறிய, ஸ்போர்ட்டி தோற்ற செடான்"),
    gens: [
      { code: "T240", src: ["allion/F001"], bodyType: "sedan" },
      { code: "T260", src: ["allion/F002"], bodyType: "sedan" },
    ],
  },
  {
    file: "toyota-belta",
    model: "Belta",
    tagline: t("Small, economical sedan", "කුඩා, ඉන්ධන පිරිමසින සෙඩාන් රථය", "சிறிய, சிக்கனமான செடான்"),
    aliases: ["Yaris", "Vios"],
    gens: [{ code: "XP90", src: ["belta/F001"], bodyType: "sedan", commons: ["Toyota Belta"] }],
  },
);

// ------------------------------------------------------------------ Batch 3
MODELS.push(
  {
    file: "toyota-prius",
    model: "Prius",
    tagline: t("The original hybrid car", "මුල්ම හයිබ්‍රිඩ් රථය", "முதல் ஹைப்ரிட் கார்"),
    gens: [
      { code: "XW10", src: ["prius/F001"], bodyType: "sedan", commons: ["Toyota Prius (XW10)"] },
      { code: "XW20", src: ["prius/F002"], bodyType: "hatchback", commons: ["Toyota Prius (XW20)"] },
      { code: "XW30", src: ["prius/F003"], bodyType: "hatchback", commons: ["Toyota Prius (XW30)"] },
      { code: "XW50", src: ["prius/F004"], bodyType: "hatchback", commons: ["Toyota Prius (XW50)"] },
      { code: "XW60", src: ["prius/F005"], bodyType: "hatchback", commons: ["Toyota Prius (XW60)"] },
    ],
  },
  {
    file: "toyota-camry",
    model: "Camry",
    tagline: t("Large, comfortable family sedan", "විශාල, සුවපහසු පවුලේ සෙඩාන් රථය", "பெரிய, வசதியான குடும்ப செடான்"),
    gens: [
      { code: "V20", src: ["camry/F001"], bodyType: "sedan" },
      { code: "V30", src: ["camry/F002"], bodyType: "sedan" },
      { code: "V40", src: [{ s: "camry/F003", chassis: /^(CV4|SV4)/ }], bodyType: "sedan" },
      { code: "XV20", src: [{ s: "camry/F003", chassis: /^(SXV2|MCV2)/ }, { s: "camry_gracia/F001", prefix: "Gracia" }], bodyType: "sedan", localName: "SXV20", commons: ["Toyota Camry (XV20)"] },
      { code: "XV30", src: ["camry/F004"], bodyType: "sedan", commons: ["Toyota Camry (XV30)"] },
      { code: "XV40", src: ["camry/F005"], bodyType: "sedan", commons: ["Toyota Camry (XV40)"] },
      { code: "XV50", src: [{ s: "camry_hybrid/F001", prefix: "Hybrid" }], bodyType: "sedan", commons: ["Toyota Camry (XV50)"] },
      { code: "XV70", src: ["camry/F006"], bodyType: "sedan", commons: ["Toyota Camry (XV70)"] },
      { code: "XV80", src: ["camry/F007"], bodyType: "sedan" },
    ],
  },
  {
    file: "toyota-mark-ii",
    model: "Mark II",
    slug: "toyota-mark-ii",
    tagline: t("Rear-wheel-drive luxury sedan", "පසු රෝද ධාවන සුඛෝපභෝගී සෙඩාන් රථය", "பின் சக்கர இயக்க சொகுசு செடான்"),
    aliases: ["Mark 2", "Cressida"],
    gens: [
      { code: "X80", src: ["mark2/F001"], bodyType: "sedan" },
      { code: "X90", src: ["mark2/F002"], bodyType: "sedan" },
      { code: "X100", src: ["mark2/F003"], bodyType: "sedan" },
    ],
  },
);
MODELS.find((m) => m.file === "toyota-mark-ii").gens.push({ code: "X110", src: ["mark2/F004"], bodyType: "sedan" });
MODELS.push(
  {
    file: "toyota-mark-x",
    model: "Mark X",
    tagline: t("Rear-wheel-drive V6 sports sedan", "පසු රෝද ධාවන V6 ක්‍රීඩා සෙඩාන් රථය", "பின் சக்கர இயக்க V6 ஸ்போர்ட்ஸ் செடான்"),
    gens: [
      { code: "X120", src: ["mark_x/F001"], bodyType: "sedan", commons: ["Toyota Mark X (X120)"] },
      { code: "X130", src: ["mark_x/F002"], bodyType: "sedan", commons: ["Toyota Mark X (X130)"] },
    ],
  },
  {
    file: "toyota-crown",
    model: "Crown",
    tagline: t("Toyota's flagship luxury sedan", "ටොයොටාවේ ප්‍රධාන සුඛෝපභෝගී සෙඩාන් රථය", "டொயோட்டாவின் முதன்மை சொகுசு செடான்"),
    gens: [
      { code: "S130", src: ["crown/F001", { s: "crown_sedan/F001", prefix: "Sedan" }], bodyType: "sedan", commons: ["Toyota Crown (S130)"] },
      { code: "S140", src: ["crown/F002"], bodyType: "sedan", commons: ["Toyota Crown (S140)"] },
      { code: "S150", src: ["crown/F003", { s: "crown_sedan/F002", prefix: "Sedan" }], bodyType: "sedan", commons: ["Toyota Crown (S150)"] },
      { code: "S170", src: ["crown_roy/F001", { s: "crown_athlete/F001", prefix: "Athlete" }], bodyType: "sedan", localName: "JZS171", commons: ["Toyota Crown (S170)"] },
      { code: "S170 Estate", slug: "toyota-crown-s170-estate", src: ["crown_estate/F001"], bodyType: "wagon", localName: "Crown Estate", commons: ["Toyota Crown Estate (S170)"] },
      { code: "S180", src: ["crown_roy/F002", { s: "crown_athlete/F002", prefix: "Athlete" }], bodyType: "sedan", localName: "GRS182", commons: ["Toyota Crown (S180)"] },
      { code: "S200", src: ["crown_roy/F003", { s: "crown_athlete/F003", prefix: "Athlete" }, { s: "crown_hybrid/F001", prefix: "Hybrid" }], bodyType: "sedan", localName: "GRS200", commons: ["Toyota Crown (S200)"] },
      { code: "S210", src: ["crown_roy/F004", { s: "crown_athlete/F004", prefix: "Athlete" }], bodyType: "sedan", localName: "AWS210", commons: ["Toyota Crown (S210)"] },
      { code: "S220", src: ["crown/F004"], bodyType: "sedan", localName: "AZSH20", commons: ["Toyota Crown (S220)"] },
      { code: "XS10", slug: "toyota-crown-sedan-xs10", src: ["crown_sedan/F003"], bodyType: "sedan", localName: "Crown Sedan (Comfort)", commons: ["Toyota Crown Sedan (XS10)", "Toyota Comfort"] },
      { code: "SH35 Crossover", slug: "toyota-crown-crossover", src: ["crown_crossover/F001"], bodyType: "sedan", localName: "Crown Crossover", commons: ["Toyota Crown Crossover"] },
      { code: "SH32 Sedan", slug: "toyota-crown-sedan-2023", src: ["crown/F005"], bodyType: "sedan", localName: "Crown Sedan", commons: ["Toyota Crown Sedan (2023)", "Toyota Crown (S230)"] },
      { code: "SH36 Sport", slug: "toyota-crown-sport", src: ["crown_sport/F001"], bodyType: "suv", localName: "Crown Sport", commons: ["Toyota Crown Sport"] },
      { code: "SH38 Estate", slug: "toyota-crown-estate", src: ["crown_estate/F002"], bodyType: "suv", localName: "Crown Estate", commons: ["Toyota Crown Estate (2025)", "Toyota Crown Estate"] },
    ],
  },
);

// ------------------------------------------------------------------ Batch 4
const P50 = /^N[A-Z]P5/;
const P160 = /^N[A-Z]P16/;
MODELS.push(
  {
    file: "toyota-chaser",
    model: "Chaser",
    tagline: t("Sporty rear-wheel-drive sedan", "ක්‍රීඩාමය පසු රෝද ධාවන සෙඩාන් රථය", "ஸ்போர்ட்டி பின் சக்கர இயக்க செடான்"),
    gens: [
      { code: "X80", src: ["chaser/F001"], bodyType: "sedan", commons: ["Toyota Chaser (X80)"] },
      { code: "X90", src: ["chaser/F002"], bodyType: "sedan", commons: ["Toyota Chaser (X90)"] },
      { code: "X100", src: ["chaser/F003"], bodyType: "sedan", commons: ["Toyota Chaser (X100)"] },
    ],
  },
  {
    file: "toyota-cresta",
    model: "Cresta",
    tagline: t("Comfortable rear-wheel-drive sedan", "සුවපහසු පසු රෝද ධාවන සෙඩාන් රථය", "வசதியான பின் சக்கர இயக்க செடான்"),
    gens: [
      { code: "X80", src: ["cresta/F001"], bodyType: "sedan", commons: ["Toyota Cresta (X80)"] },
      { code: "X90", src: ["cresta/F002"], bodyType: "sedan", commons: ["Toyota Cresta (X90)"] },
      { code: "X100", src: ["cresta/F003"], bodyType: "sedan", commons: ["Toyota Cresta (X100)"] },
    ],
  },
  {
    file: "toyota-platz",
    model: "Platz",
    tagline: t("Small, economical sedan", "කුඩා, ඉන්ධන පිරිමසින සෙඩාන් රථය", "சிறிய, சிக்கனமான செடான்"),
    aliases: ["Echo", "Yaris sedan"],
    gens: [{ code: "XP10", src: ["platz/F001"], bodyType: "sedan", commons: ["Toyota Platz", "Toyota Echo sedan"] }],
  },
  {
    file: "toyota-probox",
    model: "Probox",
    tagline: t("Tough, economical business van", "ශක්තිමත්, ඉන්ධන පිරිමසින ව්‍යාපාරික වෑන් රථය", "உறுதியான, சிக்கனமான வணிக வேன்"),
    gens: [
      { code: "XP50", src: [{ s: "probox_van/F001", chassis: P50 }, { s: "probox/F001", prefix: "Wagon" }], bodyType: "van", localName: "NCP51V", commons: ["Toyota Probox"] },
      { code: "XP160", src: [{ s: "probox_van/F001", chassis: P160 }], bodyType: "van", localName: "NCP160V", commons: ["Toyota Probox (XP160)", "Toyota Probox"] },
    ],
  },
  {
    file: "toyota-succeed",
    model: "Succeed",
    tagline: t("Roomy, economical business van", "ඉඩකඩ සහිත, ඉන්ධන පිරිමසින ව්‍යාපාරික වෑන් රථය", "விசாலமான, சிக்கனமான வணிக வேன்"),
    gens: [
      { code: "XP50", src: [{ s: "succeed_van/F001", chassis: P50 }, { s: "succeed/F001", prefix: "Wagon" }], bodyType: "van", localName: "NCP51V", commons: ["Toyota Succeed"] },
      { code: "XP160", src: [{ s: "succeed_van/F001", chassis: P160 }], bodyType: "van", localName: "NCP160V", commons: ["Toyota Succeed (XP160)", "Toyota Succeed"] },
    ],
  },
);

// ------------------------------------------------------------------ Batch 5
MODELS.push(
  {
    file: "toyota-will-vi",
    model: "WiLL Vi",
    slug: "toyota-will-vi",
    tagline: t("Quirky retro-style small sedan", "විශේෂ පැරණි මෝස්තරයේ කුඩා සෙඩාන් රථය", "தனித்துவமான பழைய பாணி சிறிய செடான்"),
    gens: [{ code: "XP10", src: ["will_vi/F001"], bodyType: "sedan", localName: "NCP19", commons: ["Toyota WiLL Vi"] }],
  },
  {
    file: "toyota-will-vs",
    model: "WiLL VS",
    slug: "toyota-will-vs",
    tagline: t("Sharp-styled sporty hatchback", "තියුණු මෝස්තරයේ ක්‍රීඩාමය හැච්බැක් රථය", "கூர்மையான வடிவ ஸ்போர்ட்டி ஹேட்ச்பேக்"),
    gens: [{ code: "E120", src: ["will_vs/F001"], bodyType: "hatchback", localName: "ZZE127", commons: ["Toyota WiLL VS"] }],
  },
  {
    file: "toyota-will-cypha",
    model: "WiLL Cypha",
    slug: "toyota-will-cypha",
    tagline: t("Small, unusual-looking hatchback", "කුඩා, අසාමාන්‍ය පෙනුමක් ඇති හැච්බැක් රථය", "சிறிய, வித்தியாசமான தோற்ற ஹேட்ச்பேக்"),
    gens: [{ code: "XP70", src: ["will_cypha/F001"], bodyType: "hatchback", localName: "NCP70", commons: ["Toyota WiLL Cypha"] }],
  },
  {
    file: "toyota-raum",
    model: "Raum",
    tagline: t("Compact car with sliding doors", "ලිස්සන දොරවල් සහිත සංයුක්ත රථය", "சறுக்கு கதவுகளுடன் கூடிய சிறிய கார்"),
    gens: [
      { code: "XZ10", src: ["raum/F001"], bodyType: "minivan", localName: "EXZ10", commons: ["Toyota Raum (Z10)", "Toyota Raum"] },
      { code: "XZ20", src: ["raum/F002"], bodyType: "minivan", localName: "NCZ20", commons: ["Toyota Raum (Z20)", "Toyota Raum"] },
    ],
  },
  {
    file: "toyota-porte",
    model: "Porte",
    tagline: t("Tall small car with a big sliding door", "විශාල ලිස්සන දොරක් සහිත උස කුඩා රථය", "பெரிய சறுக்கு கதவுடன் உயரமான சிறிய கார்"),
    gens: [
      { code: "XP10", src: ["porte/F001"], bodyType: "minivan", localName: "NNP10", commons: ["Toyota Porte (XP10)", "Toyota Porte"] },
      { code: "XP140", src: ["porte/F002"], bodyType: "minivan", localName: "NCP141", commons: ["Toyota Porte (XP140)", "Toyota Porte"] },
    ],
  },
  {
    file: "toyota-ractis",
    model: "Ractis",
    tagline: t("Roomy, practical small hatchback", "ඉඩකඩ සහිත, ප්‍රායෝගික කුඩා හැච්බැක් රථය", "விசாலமான, நடைமுறை சிறிய ஹேட்ச்பேக்"),
    aliases: ["Verso-S"],
    gens: [
      { code: "XP100", src: ["ractis/F001"], bodyType: "hatchback", localName: "NCP100", commons: ["Toyota Ractis (XP100)"] },
      { code: "XP120", src: ["ractis/F002"], bodyType: "hatchback", localName: "NCP120", commons: ["Toyota Ractis (XP120)"] },
    ],
  },
  {
    file: "toyota-auris",
    model: "Auris",
    tagline: t("Practical Corolla-based hatchback", "කොරොලා මත පදනම් වූ ප්‍රායෝගික හැච්බැක් රථය", "கொரோலா அடிப்படையிலான நடைமுறை ஹேட்ச்பேக்"),
    gens: [
      { code: "E150", src: ["auris/F001"], bodyType: "hatchback", localName: "NZE151", commons: ["Toyota Auris (E150)"] },
      { code: "E180", src: ["auris/F002"], bodyType: "hatchback", localName: "NZE181", commons: ["Toyota Auris (E180)"] },
    ],
  },
);

// ------------------------------------------------------------------ Batch 6
MODELS.push(
  {
    file: "toyota-wish",
    model: "Wish",
    tagline: t("Seven-seat family car", "ආසන හතක පවුලේ රථය", "ஏழு இருக்கை குடும்ப கார்"),
    gens: [
      { code: "AE10", src: ["wish/F001"], bodyType: "minivan", localName: "ZNE10G", commons: ["Toyota Wish (AE10)", "Toyota Wish"] },
      { code: "AE20", src: ["wish/F002"], bodyType: "minivan", localName: "ZGE20G", commons: ["Toyota Wish (AE20)", "Toyota Wish"] },
    ],
  },
  {
    file: "toyota-prius-alpha",
    model: "Prius Alpha",
    slug: "toyota-prius-alpha",
    tagline: t("Roomy hybrid wagon, five or seven seats", "ආසන පහක් හෝ හතක් සහිත ඉඩකඩ හයිබ්‍රිඩ් වැගන් රථය", "ஐந்து அல்லது ஏழு இருக்கை விசாலமான ஹைப்ரிட் வேகன்"),
    aliases: ["Prius α", "Prius v", "Prius+"],
    gens: [{ code: "XW40", src: ["prius_alpha/F001"], bodyType: "wagon", localName: "ZVW41W", commons: ["Toyota Prius α", "Toyota Prius v"] }],
  },
  {
    file: "toyota-caldina",
    model: "Caldina",
    tagline: t("Sporty station wagon", "ක්‍රීඩාමය ස්ටේෂන් වැගන් රථය", "ஸ்போர்ட்டி ஸ்டேஷன் வேகன்"),
    gens: [
      { code: "T190", src: ["caldina/F001"], bodyType: "wagon", localName: "ST191G", commons: ["Toyota Caldina (T190)"] },
      { code: "T210", src: ["caldina/F002"], bodyType: "wagon", localName: "ST210G", commons: ["Toyota Caldina (T210)"] },
      { code: "T240", src: ["caldina/F003"], bodyType: "wagon", localName: "AZT241W", commons: ["Toyota Caldina (T240)"] },
    ],
  },
  {
    file: "toyota-corsa",
    model: "Corsa",
    tagline: t("Small, simple and economical car", "කුඩා, සරල සහ ඉන්ධන පිරිමසින රථය", "சிறிய, எளிய, சிக்கனமான கார்"),
    gens: [
      { code: "L40", src: ["corsa/F001"], bodyType: "sedan", localName: "EL41", commons: ["Toyota Corsa (L40)"] },
      { code: "L50", src: ["corsa/F002"], bodyType: "sedan", localName: "EL51", commons: ["Toyota Corsa (L50)"] },
    ],
  },
  {
    file: "toyota-tercel",
    model: "Tercel",
    tagline: t("Small, economical sedan", "කුඩා, ඉන්ධන පිරිමසින සෙඩාන් රථය", "சிறிய, சிக்கனமான செடான்"),
    gens: [
      { code: "L40", src: ["tercel/F001"], bodyType: "sedan", localName: "EL41", commons: ["Toyota Tercel (L40)"] },
      { code: "L50", src: ["tercel/F002"], bodyType: "sedan", localName: "EL51", commons: ["Toyota Tercel (L50)"] },
    ],
  },
);

// ------------------------------------------------------------------ Batch 7
MODELS.push(
  {
    file: "toyota-ist",
    model: "ist",
    slug: "toyota-ist",
    tagline: t("Small hatchback with a raised, SUV-like look", "උස් SUV පෙනුමක් ඇති කුඩා හැච්බැක් රථය", "SUV போன்ற உயர்ந்த தோற்ற சிறிய ஹேட்ச்பேக்"),
    aliases: ["Scion xA", "Urban Cruiser"],
    gens: [
      { code: "XP60", src: ["ist/F001"], bodyType: "hatchback", localName: "NCP61", commons: ["Toyota ist (XP60)", "Toyota ist"] },
      { code: "XP110", src: ["ist/F002"], bodyType: "hatchback", localName: "NCP110", commons: ["Toyota ist (XP110)", "Toyota Urban Cruiser"] },
    ],
  },
  {
    file: "toyota-bb",
    model: "bB",
    slug: "toyota-bb",
    tagline: t("Boxy, roomy small car", "කොටු හැඩැති, ඉඩකඩ සහිත කුඩා රථය", "பெட்டி வடிவ, விசாலமான சிறிய கார்"),
    aliases: ["Scion xB"],
    gens: [
      { code: "XP30", src: ["bb/F001"], bodyType: "hatchback", localName: "NCP31", commons: ["Toyota bB (XP30)", "Toyota bB"] },
      { code: "QNC20", src: ["bb/F002"], bodyType: "hatchback", localName: "QNC21", commons: ["Toyota bB (QNC20)", "Toyota bB"] },
    ],
  },
  {
    file: "toyota-corolla-rumion",
    model: "Corolla Rumion",
    tagline: t("Boxy, roomy Corolla hatchback", "කොටු හැඩැති, ඉඩකඩ සහිත කොරොලා හැච්බැක් රථය", "பெட்டி வடிவ, விசாலமான கொரோலா ஹேட்ச்பேக்"),
    aliases: ["Scion xB", "Rumion"],
    gens: [{ code: "E150", src: ["corolla_rumion/F001"], bodyType: "hatchback", localName: "NZE151N", commons: ["Toyota Corolla Rumion"] }],
  },
  {
    file: "toyota-corolla-runx",
    model: "Corolla Runx",
    tagline: t("Corolla hatchback", "කොරොලා හැච්බැක් රථය", "கொரோலா ஹேட்ச்பேக்"),
    aliases: ["Corolla", "Runx"],
    gens: [{ code: "E120", src: ["corolla_runx/F001"], bodyType: "hatchback", localName: "NZE121", commons: ["Toyota Corolla Runx", "Toyota Corolla (E120) hatchback"] }],
  },
  {
    file: "toyota-allex",
    model: "Allex",
    tagline: t("Sporty Corolla hatchback", "ක්‍රීඩාමය කොරොලා හැච්බැක් රථය", "ஸ்போர்ட்டி கொரோலா ஹேட்ச்பேக்"),
    gens: [{ code: "E120", src: ["alex/F001"], bodyType: "hatchback", localName: "NZE121", commons: ["Toyota Allex"] }],
  },
);

// ------------------------------------------------------------------ Batch 8
MODELS.push(
  {
    file: "toyota-corolla-spacio",
    model: "Corolla Spacio",
    tagline: t("Compact Corolla people carrier", "සංයුක්ත කොරොලා මිනිස් ප්‍රවාහන රථය", "சிறிய கொரோலா மக்கள் வாகனம்"),
    aliases: ["Corolla Verso"],
    gens: [
      { code: "E110", src: ["corolla_spacio/F001"], bodyType: "minivan", localName: "AE111N", commons: ["Toyota Corolla Spacio (E110)", "Toyota Corolla Spacio"] },
      { code: "E120", src: ["corolla_spacio/F002"], bodyType: "minivan", localName: "NZE121N", commons: ["Toyota Corolla Spacio (E120)", "Toyota Corolla Verso (E120)"] },
    ],
  },
  {
    file: "toyota-spade",
    model: "Spade",
    tagline: t("Tall small car with a big sliding door", "විශාල ලිස්සන දොරක් සහිත උස කුඩා රථය", "பெரிய சறுக்கு கதவுடன் உயரமான சிறிய கார்"),
    aliases: ["Porte"],
    gens: [{ code: "XP140", src: ["spade/F001"], bodyType: "minivan", localName: "NCP141", commons: ["Toyota Spade"] }],
  },
  {
    file: "toyota-funcargo",
    model: "Funcargo",
    tagline: t("Boxy small car with a huge load space", "විශාල බඩු ඉඩක් සහිත කොටු හැඩැති කුඩා රථය", "பெரிய சரக்கு இடம் கொண்ட பெட்டி வடிவ சிறிய கார்"),
    aliases: ["Yaris Verso"],
    gens: [{ code: "XP20", src: ["funcargo/F001"], bodyType: "minivan", localName: "NCP20", commons: ["Toyota Funcargo", "Toyota Yaris Verso"] }],
  },
  {
    file: "toyota-corolla-wagon",
    model: "Corolla Wagon",
    tagline: t("Practical Corolla estate", "ප්‍රායෝගික කොරොලා වැගන් රථය", "நடைமுறை கொரோலா வேகன்"),
    aliases: ["Corolla", "100 wagon"],
    gens: [{ code: "E100", src: ["corolla_wgn/F001"], bodyType: "wagon", localName: "AE100G", commons: ["Toyota Corolla (E100) wagon", "Toyota Corolla Wagon (E100)"] }],
  },
  {
    file: "toyota-corolla-touring",
    model: "Corolla Touring",
    tagline: t("Corolla station wagon, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් කොරොලා ස්ටේෂන් වැගන් රථය", "பெட்ரோல் அல்லது ஹைப்ரிட் கொரோலா ஸ்டேஷன் வேகன்"),
    aliases: ["Corolla Touring Sports", "Corolla wagon"],
    gens: [{ code: "E210", src: ["corolla_touring/F001"], bodyType: "wagon", localName: "ZWE211W", commons: ["Toyota Corolla Touring", "Toyota Corolla (E210) wagon"] }],
  },
);

// ------------------------------------------------------------------ Batch 9
MODELS.push(
  {
    file: "toyota-sienta",
    model: "Sienta",
    tagline: t("Compact seven-seater with sliding doors", "ලිස්සන දොරවල් සහිත සංයුක්ත ආසන හතක රථය", "சறுக்கு கதவுகளுடன் சிறிய ஏழு இருக்கை வாகனம்"),
    gens: [
      { code: "XP80", src: ["sienta/F001"], bodyType: "minivan", localName: "NCP81G", commons: ["Toyota Sienta (XP80)"] },
      { code: "XP170", src: ["sienta/F002"], bodyType: "minivan", localName: "NHP170G", commons: ["Toyota Sienta (XP170)"] },
      { code: "XP210", src: ["sienta/F003"], bodyType: "minivan", localName: "MXPL10G", commons: ["Toyota Sienta (XP210)"] },
    ],
  },
  {
    file: "toyota-isis",
    model: "Isis",
    tagline: t("Seven-seater with a pillarless sliding door", "කණුවක් නැති ලිස්සන දොරක් සහිත ආසන හතක රථය", "தூண் இல்லாத சறுக்கு கதவுடன் ஏழு இருக்கை வாகனம்"),
    gens: [{ code: "XM10", src: ["isis/F001"], bodyType: "minivan", localName: "ANM10W", commons: ["Toyota Isis"] }],
  },
  {
    file: "toyota-roomy",
    model: "Roomy",
    tagline: t("Small, tall car with sliding doors", "ලිස්සන දොරවල් සහිත කුඩා, උස රථය", "சறுக்கு கதவுகளுடன் சிறிய, உயரமான கார்"),
    aliases: ["Daihatsu Thor"],
    gens: [{ code: "M900", src: ["roomy/F001"], bodyType: "minivan", localName: "M900A", commons: ["Toyota Roomy", "Daihatsu Thor"] }],
  },
  {
    file: "toyota-tank",
    model: "Tank",
    tagline: t("Small, tall car with sliding doors", "ලිස්සන දොරවල් සහිත කුඩා, උස රථය", "சறுக்கு கதவுகளுடன் சிறிய, உயரமான கார்"),
    aliases: ["Roomy", "Daihatsu Thor"],
    gens: [{ code: "M900", src: ["tank/F001"], bodyType: "minivan", localName: "M900A", commons: ["Toyota Tank", "Daihatsu Thor"] }],
  },
  {
    file: "toyota-fj-cruiser",
    model: "FJ Cruiser",
    slug: "toyota-fj-cruiser",
    tagline: t("Retro-style off-road SUV", "පැරණි මෝස්තරයේ මාර්ගයෙන් පිටත SUV රථය", "பழைய பாணி ஆஃப்-ரோடு SUV"),
    gens: [{ code: "XJ10", src: ["fj_cruiser/F001"], bodyType: "suv", localName: "GSJ15W", commons: ["Toyota FJ Cruiser"] }],
  },
  {
    file: "toyota-crown-majesta",
    model: "Crown Majesta",
    tagline: t("The largest, most luxurious Crown", "විශාලතම, වඩාත්ම සුඛෝපභෝගී ක්‍රවුන් රථය", "மிகப் பெரிய, மிகவும் சொகுசான கிரவுன்"),
    gens: [
      { code: "S140", src: ["crown_majesta/F001"], bodyType: "sedan", localName: "UZS141", commons: ["Toyota Crown Majesta (S140)"] },
      { code: "S150", src: ["crown_majesta/F002"], bodyType: "sedan", localName: "UZS151", commons: ["Toyota Crown Majesta (S150)"] },
      { code: "S170", src: ["crown_majesta/F003"], bodyType: "sedan", localName: "UZS171", commons: ["Toyota Crown Majesta (S170)"] },
      { code: "S180", src: ["crown_majesta/F004"], bodyType: "sedan", localName: "UZS186", commons: ["Toyota Crown Majesta (S180)"] },
      { code: "S200", src: ["crown_majesta/F005"], bodyType: "sedan", localName: "URS206", commons: ["Toyota Crown Majesta (S200)"] },
      { code: "S210", src: ["crown_majesta/F006"], bodyType: "sedan", localName: "GWS214", commons: ["Toyota Crown Majesta (S210)"] },
    ],
  },
);

// ----------------------------------------------------------------- Batch 10
MODELS.push(
  {
    file: "toyota-estima",
    model: "Estima",
    tagline: t("Egg-shaped eight-seat people carrier", "බිත්තර හැඩැති ආසන අටක මිනිස් ප්‍රවාහන රථය", "முட்டை வடிவ எட்டு இருக்கை மக்கள் வாகனம்"),
    aliases: ["Previa"],
    gens: [
      { code: "XR10", src: ["estima/F001"], bodyType: "minivan", localName: "TCR10W", commons: ["Toyota Estima (XR10)", "Toyota Previa (XR10)"] },
      { code: "XR30", src: ["estima/F002", { s: "estima_hybrid/F001", prefix: "Hybrid" }], bodyType: "minivan", localName: "ACR30W", commons: ["Toyota Estima (XR30)", "Toyota Previa (XR30)"] },
      { code: "XR50", src: ["estima/F003", { s: "estima_hybrid/F002", prefix: "Hybrid" }], bodyType: "minivan", localName: "ACR50W", commons: ["Toyota Estima (XR50)", "Toyota Previa (XR50)"] },
    ],
  },
  {
    file: "toyota-estima-emina",
    model: "Estima Emina",
    tagline: t("Narrow-body Estima people carrier", "පටු සිරුරු සහිත එස්ටිමා මිනිස් ප්‍රවාහන රථය", "குறுகிய உடல் எஸ்டிமா மக்கள் வாகனம்"),
    aliases: ["Estima", "Emina"],
    gens: [{ code: "XR10", src: ["estima_emina/F001"], bodyType: "minivan", localName: "TCR10G", commons: ["Toyota Estima Emina"] }],
  },
  {
    file: "toyota-estima-lucida",
    model: "Estima Lucida",
    tagline: t("Narrow-body Estima people carrier", "පටු සිරුරු සහිත එස්ටිමා මිනිස් ප්‍රවාහන රථය", "குறுகிய உடல் எஸ்டிமா மக்கள் வாகனம்"),
    aliases: ["Estima", "Lucida"],
    gens: [{ code: "XR10", src: ["estima_lucida/F001"], bodyType: "minivan", localName: "TCR10G", commons: ["Toyota Estima Lucida"] }],
  },
  {
    file: "toyota-alphard",
    model: "Alphard",
    tagline: t("Large luxury people carrier", "විශාල සුඛෝපභෝගී මිනිස් ප්‍රවාහන රථය", "பெரிய சொகுசு மக்கள் வாகனம்"),
    gens: [
      { code: "AH10", src: ["alphard/F001", { s: "alphard_hybrid/F001", prefix: "Hybrid" }], bodyType: "minivan", localName: "ANH10W", commons: ["Toyota Alphard (AH10)"] },
      { code: "AH20", src: ["alphard/F002", { s: "alphard_hybrid/F002", prefix: "Hybrid" }], bodyType: "minivan", localName: "ANH20W", commons: ["Toyota Alphard (AH20)"] },
      { code: "AH30", src: ["alphard/F003"], bodyType: "minivan", localName: "AGH30W", commons: ["Toyota Alphard (AH30)"] },
      { code: "AH40", src: ["alphard/F004"], bodyType: "minivan", localName: "AAHH40W", commons: ["Toyota Alphard (AH40)"] },
    ],
  },
  {
    file: "toyota-vellfire",
    model: "Vellfire",
    tagline: t("Large luxury people carrier, bolder styling", "නිර්භීත මෝස්තරයක් සහිත විශාල සුඛෝපභෝගී මිනිස් ප්‍රවාහන රථය", "துணிச்சலான வடிவில் பெரிய சொகுசு மக்கள் வாகனம்"),
    aliases: ["Alphard"],
    gens: [
      { code: "AH20", src: ["vellfire/F001", { s: "vellfire_hybrid/F001", prefix: "Hybrid" }], bodyType: "minivan", localName: "ANH20W", commons: ["Toyota Vellfire (AH20)"] },
      { code: "AH30", src: ["vellfire/F002"], bodyType: "minivan", localName: "AGH30W", commons: ["Toyota Vellfire (AH30)"] },
      { code: "AH40", src: ["vellfire/F003"], bodyType: "minivan", localName: "TAHA40W", commons: ["Toyota Vellfire (AH40)", "Toyota Alphard (AH40)"] },
    ],
  },
);

// ----------------------------------------------------------------- Batch 11
MODELS.push(
  {
    file: "toyota-land-cruiser",
    model: "Land Cruiser",
    tagline: t("Toyota's toughest full-size 4x4", "ටොයොටාහි ශක්තිමත්ම පූර්ණ ප්‍රමාණයේ 4x4 රථය", "டொயோட்டாவின் மிக உறுதியான முழு அளவு 4x4"),
    gens: [
      { code: "J60", src: ["land_cruiser_60/F001"], start: 1980, end: 1990, bodyType: "suv", localName: "HJ61", commons: ["Toyota Land Cruiser (J60)"] },
      { code: "J70", src: [{ s: "land_cruiser_70/F001", chassis: /^(BJ|PZJ|HZJ|LJ)7/ }], end: 2004, bodyType: "suv", localName: "HZJ76", commons: ["Toyota Land Cruiser (J70)"] },
      { code: "J70 2014", src: [{ s: "land_cruiser_70/F001", chassis: /^GRJ7/ }, "land_cruiser_70_pick_up/F001"], start: 2014, end: 2015, bodyType: "suv", localName: "GRJ76", commons: ["Toyota Land Cruiser (J70)"] },
      { code: "J70 2023", src: [{ s: "land_cruiser_70/F001", chassis: /^GDJ7/ }], start: 2023, bodyType: "suv", localName: "GDJ76", commons: ["Toyota Land Cruiser (J70)"] },
      { code: "J80", src: ["land_cruiser_80/F001"], start: 1989, end: 1997, bodyType: "suv", localName: "HDJ81", commons: ["Toyota Land Cruiser (J80)"] },
      { code: "J100", src: ["land_cruiser/F002"], bodyType: "suv", localName: "HDJ101", commons: ["Toyota Land Cruiser (J100)"] },
      { code: "J200", src: ["land_cruiser_200/F001"], bodyType: "suv", localName: "URJ202", commons: ["Toyota Land Cruiser (J200)"] },
      { code: "J300", src: ["land_cruiser_300/F001"], bodyType: "suv", localName: "VJA300", commons: ["Toyota Land Cruiser (J300)"] },
    ],
  },
  {
    file: "toyota-land-cruiser-prado",
    model: "Land Cruiser Prado",
    tagline: t("Mid-size Land Cruiser for family and off-road use", "පවුලට සහ මාර්ගයෙන් පිටත ගමනට මධ්‍යම ප්‍රමාණයේ ලෑන්ඩ් ක්‍රූසර්", "குடும்பத்திற்கும் ஆஃப்-ரோடுக்கும் நடுத்தர அளவு லேண்ட் க்ரூசர்"),
    aliases: ["Land Cruiser"],
    gens: [
      { code: "J70", src: ["land_cruiser_prado/F001"], bodyType: "suv", localName: "KZJ78", commons: ["Toyota Land Cruiser Prado (J70)"] },
      { code: "J90", src: ["land_cruiser_prado/F002"], bodyType: "suv", localName: "KZJ95", commons: ["Toyota Land Cruiser Prado (J90)"] },
      { code: "J120", src: ["land_cruiser_prado/F003"], bodyType: "suv", localName: "TRJ120", commons: ["Toyota Land Cruiser Prado (J120)"] },
      { code: "J150", src: ["land_cruiser_prado/F004"], end: 2024, bodyType: "suv", localName: "TRJ150", commons: ["Toyota Land Cruiser Prado (J150)"] },
      { code: "J250", src: ["land_cruiser_250/F001"], start: 2024, bodyType: "suv", localName: "GDJ250", commons: ["Toyota Land Cruiser (J250)"] },
    ],
  },
);

// ----------------------------------------------------------------- Batch 12
MODELS.push(
  {
    file: "toyota-rav4",
    model: "RAV4",
    tagline: t("Compact SUV, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් සංයුක්ත SUV රථය", "பெட்ரோல் அல்லது ஹைப்ரிட் சிறிய SUV"),
    gens: [
      { code: "XA10", src: ["rav4/F001"], bodyType: "suv" },
      { code: "XA20", src: ["rav4/F002"], bodyType: "suv" },
      { code: "XA30", src: ["rav4/F003"], bodyType: "suv" },
      { code: "XA50", src: ["rav4/F004"], bodyType: "suv" },
      { code: "XA60", src: ["rav4/F005"], bodyType: "suv" },
    ],
  },
  {
    file: "toyota-harrier",
    model: "Harrier",
    tagline: t("Comfortable luxury SUV, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් සුවපහසු සුඛෝපභෝගී SUV රථය", "பெட்ரோல் அல்லது ஹைப்ரிட் வசதியான சொகுசு SUV"),
    aliases: ["Lexus RX"],
    gens: [
      { code: "XU10", src: ["harrier/F001"], bodyType: "suv" },
      { code: "XU30", src: ["harrier/F002", { s: "harrier_hybrid/F001", prefix: "Hybrid" }], bodyType: "suv" },
      { code: "XU60", src: ["harrier/F003"], bodyType: "suv" },
      { code: "XU80", src: ["harrier/F004"], bodyType: "suv" },
    ],
  },
  {
    file: "toyota-c-hr",
    model: "C-HR",
    tagline: t("Coupe-styled compact crossover, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් කූපේ හැඩැති සංයුක්ත ක්‍රොස්ඕවර්", "பெட்ரோல் அல்லது ஹைப்ரிட் கூபே பாணி சிறிய கிராஸ்ஓவர்"),
    gens: [{ code: "AX10", src: ["c_hr/F001"], bodyType: "suv" }],
  },
  {
    file: "toyota-raize",
    model: "Raize",
    tagline: t("Small, light SUV for town and country", "නගරයට සහ ගමට කුඩා, සැහැල්ලු SUV රථය", "நகரத்திற்கும் கிராமத்திற்கும் சிறிய, இலகுவான SUV"),
    aliases: ["Daihatsu Rocky"],
    gens: [{ code: "A200", src: ["raize/F001"], bodyType: "suv" }],
  },
  {
    file: "toyota-yaris-cross",
    model: "Yaris Cross",
    tagline: t("Small SUV, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් කුඩා SUV රථය", "பெட்ரோல் அல்லது ஹைப்ரிட் சிறிய SUV"),
    gens: [{ code: "XP210", src: ["yariscross/F001"], bodyType: "suv" }],
  },
  {
    file: "toyota-corolla-cross",
    model: "Corolla Cross",
    tagline: t("Compact family SUV, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් සංයුක්ත පවුලේ SUV රථය", "பெட்ரோல் அல்லது ஹைப்ரிட் சிறிய குடும்ப SUV"),
    gens: [{ code: "XG10", src: ["corolla_cross/F001"], bodyType: "suv" }],
  },
  {
    file: "toyota-vanguard",
    model: "Vanguard",
    tagline: t("Roomy SUV with up to seven seats", "ආසන හතක් දක්වා ඉඩකඩ සහිත SUV රථය", "ஏழு இருக்கைகள் வரை கொண்ட விசாலமான SUV"),
    aliases: ["RAV4"],
    gens: [{ code: "XA30", src: ["vanguard/F001"], bodyType: "suv" }],
  },
  {
    file: "toyota-kluger",
    model: "Kluger",
    tagline: t("Seven-seat SUV, petrol or hybrid", "පෙට්‍රල් හෝ හයිබ්‍රිඩ් ආසන හතේ SUV රථය", "பெட்ரோல் அல்லது ஹைப்ரிட் ஏழு இருக்கை SUV"),
    aliases: ["Highlander"],
    gens: [{ code: "XU20", src: ["kluger/F001", { s: "kluger_hybrid/F001", prefix: "Hybrid" }], bodyType: "suv" }],
  },
  {
    file: "toyota-rush",
    model: "Rush",
    tagline: t("Small, tough SUV", "කුඩා, ශක්තිමත් SUV රථය", "சிறிய, உறுதியான SUV"),
    aliases: ["Daihatsu Be-go", "Daihatsu Terios"],
    gens: [{ code: "J200", src: ["rash/F001"], bodyType: "suv" }],
  },
  {
    file: "toyota-hilux-surf",
    model: "Hilux Surf",
    tagline: t("Hilux-based off-road SUV", "හයිලක්ස් මත පදනම් වූ මාර්ගයෙන් පිටත SUV රථය", "ஹைலக்ஸ் அடிப்படையிலான ஆஃப்-ரோடு SUV"),
    aliases: ["4Runner"],
    gens: [
      { code: "N130", src: ["hilux_surf/F001"], bodyType: "suv" },
      { code: "N180", src: ["hilux_surf/F002"], bodyType: "suv" },
      { code: "N210", src: ["hilux_surf/F003"], bodyType: "suv" },
    ],
  },
);

// ----------------------------------------------------------------- Batch 13
MODELS.push(
  {
    file: "toyota-noah",
    model: "Noah",
    tagline: t("Boxy family minivan with sliding doors, petrol or hybrid", "ලිස්සන දොරවල් සහිත පවුලේ මිනිවෑන් රථය, පෙට්‍රල් හෝ හයිබ්‍රිඩ්", "நெகிழ் கதவுகள் கொண்ட குடும்ப மினிவேன், பெட்ரோல் அல்லது ஹைப்ரிட்"),
    aliases: ["Voxy"],
    gens: [
      { code: "R60", src: ["noah/F001"], bodyType: "minivan", localName: "AZR60G", commons: ["Toyota Noah (R60)"] },
      { code: "R70", src: ["noah/F002"], bodyType: "minivan", localName: "ZRR70G", commons: ["Toyota Noah (R70)"] },
      { code: "R80", src: ["noah/F003"], bodyType: "minivan", localName: "ZRR80G", commons: ["Toyota Noah (R80)"] },
      { code: "R90", src: ["noah/F004"], bodyType: "minivan", localName: "ZWR90W", commons: ["Toyota Noah (R90)"] },
    ],
  },
  {
    file: "toyota-voxy",
    model: "Voxy",
    tagline: t("Sporty-looking family minivan, petrol or hybrid", "ක්‍රීඩාශීලී පෙනුමක් ඇති පවුලේ මිනිවෑන් රථය, පෙට්‍රල් හෝ හයිබ්‍රිඩ්", "விளையாட்டுத் தோற்றமுள்ள குடும்ப மினிவேன், பெட்ரோல் அல்லது ஹைப்ரிட்"),
    aliases: ["Noah"],
    gens: [
      { code: "R60", src: ["voxy/F001"], bodyType: "minivan", localName: "AZR60G", commons: ["Toyota Voxy (R60)"] },
      { code: "R70", src: ["voxy/F002"], bodyType: "minivan", localName: "ZRR70W", commons: ["Toyota Voxy (R70)"] },
      { code: "R80", src: ["voxy/F003"], bodyType: "minivan", localName: "ZRR80W", commons: ["Toyota Voxy (R80)"] },
      { code: "R90", src: ["voxy/F004"], bodyType: "minivan", localName: "ZWR90W", commons: ["Toyota Voxy (R90)"] },
    ],
  },
  {
    file: "toyota-esquire",
    model: "Esquire",
    tagline: t("Upmarket family minivan, petrol or hybrid", "උසස් පවුලේ මිනිවෑන් රථය, පෙට්‍රල් හෝ හයිබ්‍රිඩ්", "உயர்தர குடும்ப மினிவேன், பெட்ரோல் அல்லது ஹைப்ரிட்"),
    aliases: ["Noah", "Voxy"],
    gens: [{ code: "R80", src: ["esquire/F001"], bodyType: "minivan", localName: "ZWR80G", commons: ["Toyota Esquire"] }],
  },
);
MODELS.push(
  {
    file: "toyota-hiace",
    model: "Hiace",
    tagline: t("Tough van, wagon and minibus for work and family", "වැඩට සහ පවුලට ශක්තිමත් වෑන්, වැගන් සහ මිනිබස් රථය", "வேலைக்கும் குடும்பத்திற்கும் உறுதியான வேன், வேகன் மற்றும் மினிபஸ்"),
    aliases: ["Regius Ace"],
    gens: [
      { code: "H100", src: [{ s: "hiace/F001", prefix: "Wagon" }, { s: "hiace_van/F001", prefix: "Van" }, { s: "hiace_commuter/F004", prefix: "Commuter" }], bodyType: "van", localName: "LH113V", commons: ["Toyota HiAce (H100)"] },
      { code: "H200", src: [{ s: "hiace/F002", prefix: "Wagon" }, { s: "hiace_van/F002", prefix: "Van" }, { s: "hiace_commuter/F005", prefix: "Commuter" }], bodyType: "van", localName: "KDH201V", commons: ["Toyota HiAce (H200)"] },
    ],
  },
  {
    file: "toyota-townace",
    model: "Townace",
    tagline: t("Compact van and family wagon", "සංයුක්ත වෑන් සහ පවුලේ වැගන් රථය", "சிறிய வேன் மற்றும் குடும்ப வேகன்"),
    aliases: ["Liteace", "Townace Noah"],
    gens: [
      { code: "R20", src: [{ s: "townace/F001", prefix: "Wagon" }, { s: "townace_van/F001", prefix: "Van" }], end: 1996, bodyType: "van", localName: "CR21G", commons: ["Toyota TownAce (R20)"] },
      { code: "R40", src: [{ s: "townace_noah/F001", prefix: "Noah" }, { s: "townace_van/F002", prefix: "Van" }], bodyType: "van", localName: "CR40G", commons: ["Toyota TownAce Noah", "Toyota TownAce (R40)"] },
      { code: "S400", src: ["townace_van/F003"], bodyType: "van", localName: "S402M", commons: ["Toyota TownAce (S400)"] },
    ],
  },
  {
    file: "toyota-liteace",
    model: "Liteace",
    tagline: t("Compact van and family wagon", "සංයුක්ත වෑන් සහ පවුලේ වැගන් රථය", "சிறிய வேன் மற்றும் குடும்ப வேகன்"),
    aliases: ["Townace", "Liteace Noah"],
    gens: [
      { code: "M30", src: [{ s: "liteace/F001", prefix: "Wagon", chassis: /^[A-Z]M[34]/ }, { s: "liteace_van/F001", prefix: "Van", chassis: /^[A-Z]M[34]/ }], end: 1992, bodyType: "van", localName: "KM36V", commons: ["Toyota LiteAce (M30)"] },
      { code: "R20", src: [{ s: "liteace/F001", prefix: "Wagon", chassis: /^[A-Z]R[23]/ }, { s: "liteace_van/F001", prefix: "Van", chassis: /^[A-Z]R[23]/ }], end: 1996, bodyType: "van", localName: "CR21G", commons: ["Toyota LiteAce (R20)", "Toyota TownAce (R20)"] },
      { code: "R40", src: [{ s: "liteace_noah/F001", prefix: "Noah" }, { s: "liteace_van/F002", prefix: "Van" }], bodyType: "van", localName: "CR40G", commons: ["Toyota LiteAce Noah", "Toyota TownAce Noah"] },
      { code: "S400", src: ["liteace_van/F003"], end: 2020, bodyType: "van", localName: "S402M", commons: ["Toyota LiteAce (S400)", "Toyota TownAce (S400)"] },
    ],
  },
);

// ----------------------------------------------------------------- Batch 14
MODELS.push(
  {
    file: "toyota-hilux",
    model: "Hilux",
    tagline: t("Tough pickup truck, single or double cab", "ශක්තිමත් පිකප් රථය, සිංගල් හෝ ඩබල් කැබ්", "உறுதியான பிக்கப் டிரக், சிங்கிள் அல்லது டபுள் கேப்"),
    aliases: ["Hilux Revo", "Hilux Vigo"],
    gens: [
      { code: "N80", src: ["hilux/F001"], start: 1988, end: 1997, bodyType: "pickup", localName: "LN85", commons: ["Toyota Hilux (fifth generation)"] },
      { code: "N140", src: ["hilux/F002"], bodyType: "pickup", localName: "LN165H", commons: ["Toyota Hilux (sixth generation)"] },
      { code: "AN120", src: ["hilux/F003"], bodyType: "pickup", localName: "GUN125", commons: ["Toyota Hilux (eighth generation)"] },
      { code: "AN220", src: ["hilux/F004"], bodyType: "pickup", localName: "GUN226", commons: ["Toyota Hilux (ninth generation)"] },
    ],
  },
);

// ----------------------------------------------------------------- Batch 15
// Related Hiace / Townace / Liteace models sold under other names.
MODELS.push(
  {
    file: "toyota-regius",
    model: "Regius",
    tagline: t("Short-nose Hiace family wagon", "කෙටි ඉදිරිපසක් සහිත හයිඒස් පවුලේ වැගන් රථය", "குட்டை முகப்புள்ள ஹையேஸ் குடும்ப வேகன்"),
    aliases: ["Hiace Regius", "Touring Hiace"],
    // Sold as Hiace Regius 1997–1999, renamed Regius in 1999 (RCH4x / KCH4x)
    gens: [{ code: "H40", src: ["hiace_regius/F001", "regius/F001"], bodyType: "minivan", localName: "RCH41W", commons: ["Toyota HiAce Regius", "Toyota Regius"] }],
  },
  {
    file: "toyota-touring-hiace",
    model: "Touring Hiace",
    tagline: t("Short-nose Hiace family wagon", "කෙටි ඉදිරිපසක් සහිත හයිඒස් පවුලේ වැගන් රථය", "குட்டை முகப்புள்ள ஹையேஸ் குடும்ப வேகன்"),
    aliases: ["Regius"],
    gens: [{ code: "H40", src: ["touring_hiace/F001"], bodyType: "minivan", localName: "RCH41W", commons: ["Toyota Touring HiAce"] }],
  },
  {
    file: "toyota-regius-ace",
    model: "Regius Ace",
    tagline: t("Hiace van sold under another name", "වෙනත් නමකින් අලෙවි කළ හයිඒස් වෑන් රථය", "வேறு பெயரில் விற்கப்பட்ட ஹையேஸ் வேன்"),
    aliases: ["Hiace"],
    gens: [
      { code: "H100", src: ["regius_ace/F001"], bodyType: "van", localName: "LH172V", commons: ["Toyota HiAce (H100)"] },
      { code: "H200", src: ["regius_ace/F002"], bodyType: "van", localName: "KDH201V", commons: ["Toyota RegiusAce", "Toyota HiAce (H200)"] },
    ],
  },
  {
    file: "toyota-granvia",
    model: "Granvia",
    tagline: t("Long-nose luxury people carrier", "දිගු ඉදිරිපසක් සහිත සුඛෝපභෝගී මගී වෑන් රථය", "நீண்ட முகப்புள்ள சொகுசு பயணிகள் வேன்"),
    aliases: ["Grand Hiace"],
    gens: [{ code: "XH10", src: ["granvia/F001"], bodyType: "minivan", localName: "VCH16W", commons: ["Toyota Granvia (XH10)", "Toyota Granvia"] }],
  },
  {
    file: "toyota-grand-hiace",
    model: "Grand Hiace",
    tagline: t("Long-nose luxury people carrier", "දිගු ඉදිරිපසක් සහිත සුඛෝපභෝගී මගී වෑන් රථය", "நீண்ட முகப்புள்ள சொகுசு பயணிகள் வேன்"),
    aliases: ["Granvia"],
    gens: [{ code: "XH10", src: ["grand_hoace/F001"], bodyType: "minivan", localName: "VCH10W", commons: ["Toyota Grand HiAce"] }],
  },
  {
    file: "toyota-hiace-truck",
    model: "Hiace Truck",
    tagline: t("Light cab-over truck", "සැහැල්ලු කැබ්-ඕවර් ට්‍රක් රථය", "இலகு கேப்-ஓவர் டிரக்"),
    aliases: ["Toyoace", "Dyna"],
    // Carsensor mixes both on one page. H80 truck (LH8x / LH9x / YH81) ended May 1995;
    // from 1995 the Hiace Truck is the Y100 Toyoace / Dyna 1-tonner (LY1xx / YY1xx).
    gens: [
      { code: "H80", src: [{ s: "hiace_truck/F001", chassis: /^[A-Z]H[89]\d/ }], start: 1985, end: 1995, bodyType: "pickup", localName: "LH85", commons: ["Toyota HiAce truck"] },
      { code: "Y100", src: [{ s: "hiace_truck/F001", chassis: /^[A-Z]Y1\d\d/ }], start: 1995, end: 2001, bodyType: "pickup", localName: "LY101", commons: [] },
    ],
  },
  {
    file: "toyota-townace-truck",
    model: "Townace Truck",
    tagline: t("Small cab-over truck", "කුඩා කැබ්-ඕවර් ට්‍රක් රථය", "சிறிய கேப்-ஓவர் டிரக்"),
    aliases: ["Liteace Truck"],
    // Codes named after the chassis codes: M50 = YM5x/6x, CM5x/6x, KM51 (1986–1999);
    // M70 = KM7x/8x, CM7x/8x (1999–2007); S400 = S402U / S412U / S403U / S413U (2008–)
    gens: [
      { code: "M50", src: [{ s: "townace_track/F001", chassis: /^[A-Z]M[56]\d/ }], start: 1986, end: 1999, bodyType: "pickup", localName: "KM51", commons: [] },
      { code: "M70", src: [{ s: "townace_track/F001", chassis: /^[A-Z]M[78]\d/ }], start: 1999, bodyType: "pickup", localName: "KM70", commons: [] },
      { code: "S400", src: ["townace_track/F002"], end: null, bodyType: "pickup", localName: "S402U", commons: ["Toyota TownAce truck", "Toyota TownAce (S400)"] },
    ],
  },
  {
    file: "toyota-liteace-truck",
    model: "Liteace Truck",
    tagline: t("Small cab-over truck", "කුඩා කැබ්-ඕවර් ට්‍රක් රථය", "சிறிய கேப்-ஓவர் டிரக்"),
    aliases: ["Townace Truck"],
    gens: [
      { code: "M50", src: [{ s: "liteace_track/F001", chassis: /^[A-Z]M[56]\d/ }], start: 1986, end: 1999, bodyType: "pickup", localName: "KM51", commons: [] },
      { code: "M70", src: [{ s: "liteace_track/F001", chassis: /^[A-Z]M[78]\d/ }], start: 1999, bodyType: "pickup", localName: "KM70", commons: [] },
      { code: "S400", src: ["liteace_track/F002"], end: 2020, bodyType: "pickup", localName: "S402U", commons: ["Toyota LiteAce truck", "Toyota TownAce (S400)"] },
    ],
  },
);

// ----------------------------------------------------------------- Batch 16
// Carsensor has one page per model (F001) mixing every generation since 1988, with
// the same period on every trim, so trims are sorted by chassis code. Generations
// as Wikipedia (ja / en) gives them, by the "U" / "Y" series number in the code:
//   U60  5th gen (1984/85–1995): BU6x–9x, WU7x–9x, YU60 (U60–U90) + LY5x / 6x, YY61 (Y50 / Y60, 1-1.5 t)
//   U100 6th gen (1995–2001): BU1xx / 2xx, RZU100 (U100–U200) + LY1xx, YY1xx (Y100) + FB4J / FB5B (3 t)
//   U300 7th gen (2t 1999–2011, 1t 2001–): BU3xx / 4xx, XZU3xx–5xx, TRU, RZU3xx (U300–U500)
//        + LY2xx, YY2xx, RZY, TRY, KDY, GDY (Y200, 1 t; GDY from Aug 2021 is a partial change, not a new generation)
//   U600 8th gen (2011–): XZU6xx / 7xx, XZC6xx (U600 / U700, hybrid XZU7xx)
const DYNA_GENS = {
  U60: /^[A-Z]{1,3}U[6-9]\d[A-Z]*$|^[A-Z]{1,3}Y[56]\d[A-Z]*$/,
  U100: /^[A-Z]{1,3}U[12]\d\d[A-Z]*$|^[A-Z]{1,3}Y1\d\d[A-Z]*$|^FB[45]/,
  U300: /^[A-Z]{1,3}U[345]\d\d[A-Z]*$|^[A-Z]{1,3}Y2\d\d[A-Z]*$/,
  U600: /^[A-Z]{2}[UC][67]\d\d[A-Z]*$/,
};
const dynaGens = (slug, ends) => [
  { code: "U60", src: [{ s: `${slug}/F001`, chassis: DYNA_GENS.U60 }], start: ends.start5, end: 1995, bodyType: "pickup", localName: "BU66" },
  { code: "U100", src: [{ s: `${slug}/F001`, chassis: DYNA_GENS.U100 }], start: 1995, end: 2001, bodyType: "pickup", localName: "BU212" },
  { code: "U300", src: [{ s: `${slug}/F001`, chassis: DYNA_GENS.U300 }], start: 1999, end: ends.end7, bodyType: "pickup", localName: "XZU411" },
  { code: "U600", src: [{ s: `${slug}/F001`, chassis: DYNA_GENS.U600 }], start: 2011, end: ends.end8, bodyType: "pickup", localName: "XZU605" },
];
MODELS.push(
  {
    file: "toyota-dyna",
    model: "Dyna",
    tagline: t("Light and medium truck, 1 to 4 tonnes", "ටොන් 1 සිට 4 දක්වා සැහැල්ලු සහ මධ්‍යම ට්‍රක් රථය", "1 முதல் 4 டன் வரையிலான இலகு மற்றும் நடுத்தர டிரக்"),
    aliases: ["Toyoace"],
    gens: dynaGens("dyna", { start5: 1984, end7: null, end8: null }),
  },
  {
    file: "toyota-toyoace",
    model: "Toyoace",
    tagline: t("Light and medium truck, 1 to 4 tonnes", "ටොන් 1 සිට 4 දක්වා සැහැල්ලු සහ මධ්‍යම ට්‍රක් රථය", "1 முதல் 4 டன் வரையிலான இலகு மற்றும் நடுத்தர டிரக்"),
    aliases: ["Dyna"],
    // Toyoace became the Dyna's twin in 1985 and was sold until March 2020
    gens: dynaGens("toyoace", { start5: 1985, end7: 2020, end8: 2020 }),
  },
);
