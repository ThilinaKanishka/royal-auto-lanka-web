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
