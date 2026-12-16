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
