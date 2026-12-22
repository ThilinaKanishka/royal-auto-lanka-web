/**
 * Research helper: the Honda models in data/vehicle-specs/ built from
 * Carsensor catalogue pages (same format as toyota-models.mjs and
 * nissan-models.mjs). Several pages can make one generation; `prefix` then
 * goes in front of their grade names ("Ferio", "Spike", "Type R").
 * Every Honda model uses mergeBody: a grade is the trim name only, so gearbox
 * and door versions of one trim are one grade (2WD / 4WD stay variants).
 * `commons`: Wikimedia Commons category names for the photos (optional).
 */
const t = (en, si, ta) => ({ en, si, ta });
const honda = { maker: "honda", brand: "Honda", mergeBody: true };

export const MODELS = [
  // ---------------------------------------------------------------- Batch 1
  {
    ...honda,
    file: "honda-vezel",
    model: "Vezel",
    aliases: ["HR-V"],
    tagline: t("Stylish compact hybrid SUV", "විලාසිතාමය සංයුක්ත හයිබ්‍රිඩ් SUV රථය", "ஸ்டைலான சிறிய ஹைப்ரிட் SUV"),
    gens: [
      { code: "RU", commons: ["Honda Vezel (1st generation)","Honda Vezel Hybrid (1st generation)"], src: ["vezel/F001"], bodyType: "suv", localName: "RU3" },
      { code: "RV", commons: ["Honda Vezel (2nd generation)","Honda Vezel e:HEV"], src: ["vezel/F002"], bodyType: "suv", localName: "RV5" },
    ],
  },
  {
    ...honda,
    file: "honda-fit",
    model: "Fit",
    aliases: ["Jazz"],
    tagline: t("Roomy, economical small hatchback", "ඉඩකඩ සහිත, ඉන්ධන පිරිමසින කුඩා හැච්බැක් රථය", "இடவசதியான, எரிபொருள் சிக்கனமான சிறிய ஹேட்ச்பேக்"),
    gens: [
      { code: "GD", commons: ["Honda Fit (1st generation)"], src: ["fit/F001"], bodyType: "hatchback" },
      // GE: the petrol Fit and the Fit Hybrid (GP1, GP4 "Hybrid …" grades)
      { code: "GE", commons: ["Honda Fit (2nd generation)","Honda Fit Hybrid (2nd generation)"], src: ["fit/F002", { s: "fit_hybrid/F001", prefix: "Hybrid" }], bodyType: "hatchback" },
      // GK: Carsensor's page has the petrol GK and the hybrid GP5 / GP6
      { code: "GK", commons: ["Honda Fit (3rd generation)","Honda Fit Hybrid (3rd generation)"], src: ["fit/F003"], bodyType: "hatchback", localName: "GP5" },
      { code: "GR", commons: ["Honda Fit (4th generation)","Honda Fit Hybrid (4th generation)"], src: ["fit/F004"], bodyType: "hatchback" },
    ],
  },
  {
    ...honda,
    file: "honda-grace",
    model: "Grace",
    aliases: ["City"],
    tagline: t("Economical compact hybrid sedan", "ඉන්ධන පිරිමසින සංයුක්ත හයිබ්‍රිඩ් සෙඩාන් රථය", "எரிபொருள் சிக்கனமான சிறிய ஹைப்ரிட் செடான்"),
    gens: [{ code: "GM", commons: ["Honda Grace","Honda Grace hybrid"], src: ["grace/F001"], bodyType: "sedan", localName: "GM4" }],
  },
  {
    ...honda,
    file: "honda-civic",
    model: "Civic",
    tagline: t("Sporty, dependable family car", "ක්‍රීඩාශීලී, විශ්වාසදායක පවුලේ රථය", "ஸ்போர்ட்டியான, நம்பகமான குடும்பக் கார்"),
    // 1979–1987 (2nd and 3rd generations) and the 9th generation's FB sedan are
    // not on Carsensor: see manual-honda-batch-1.mjs
    gens: [
      // EF: the hatchback and the sedan pages (the Civic Shuttle is its own file)
      { code: "EF", commons: ["Honda Civic (1987) hatchback","Honda Civic (1987) sedan","Honda Civic (1987)"], src: ["civic/F001", "civic_sedan/F001"], bodyType: "hatchback" },
      // EG: hatchback, the Civic Ferio sedan and the US-built Civic Coupe (EJ1)
      { code: "EG", commons: ["Honda Civic (1991) hatchback","Honda Civic (1991) sedan","Honda Civic (1991)"], src: ["civic/F002", { s: "civic_ferio/F001", prefix: "Ferio" }, { s: "civic_coupe/F001", prefix: "Coupe" }], bodyType: "hatchback" },
      // EK: hatchback, Ferio, Coupe (EJ7), Type R (EK9) and the natural-gas GX
      {
        code: "EK", commons: ["Honda Civic (1995) hatchback","Honda Civic (1995) sedan","Honda Civic (1995)"],
        src: ["civic/F003", { s: "civic_ferio/F002", prefix: "Ferio" }, { s: "civic_coupe/F002", prefix: "Coupe" }, { s: "civic_type_r/F001", prefix: "Type R" }, { s: "civic_gx/F001", prefix: "GX" }],
        bodyType: "hatchback",
      },
      // EU: hatchback, Ferio, Civic Hybrid (ES9), Type R (EP3) and GX (EN2)
      {
        code: "EU", commons: ["Honda Civic (2000) hatchback","Honda Civic (2000) sedan","Honda Civic (2000)"],
        src: ["civic/F004", { s: "civic_ferio/F003", prefix: "Ferio" }, { s: "civic_sedan_hybrid/F001", prefix: "Hybrid" }, { s: "civic_type_r/F002", prefix: "Type R" }, { s: "civic_gx/F002", prefix: "GX" }],
        bodyType: "hatchback",
      },
      // FD: the sedan, Civic Hybrid (FD3) and Type R (FD2)
      { code: "FD", commons: ["Honda Civic (2005, Japan)","Honda Civic (2005)"], src: ["civic_sedan/F002", { s: "civic_sedan_hybrid/F002", prefix: "Hybrid" }, { s: "civic_type_r/F003", prefix: "Type R" }], bodyType: "sedan" },
      // FB (9th generation): Japan only had the Type R (FK2); the FB sedan grades are
      // added by manual-honda-batch-1.mjs
      { code: "FB", commons: ["Honda Civic (2011, Malaysia)","Honda Civic (2011, Asia-Pacific)","Honda Civic (2011)"], src: [{ s: "civic_type_r/F004", prefix: "Type R" }], bodyType: "sedan", start: 2011 },
      // FC / FK: the hatchback (FK7), the sedan (FC1) and the Type R (FK8)
      { code: "FC", commons: ["Honda Civic (2015) hatchback","Honda Civic (2015) sedan","Honda Civic (2015)"], src: [{ s: "civic/F005", prefix: "Hatchback" }, { s: "civic_sedan/F003", prefix: "Sedan" }, { s: "civic_type_r/F005", prefix: "Type R" }], bodyType: "hatchback" },
      { code: "FL", commons: ["Honda Civic (2021) hatchback","Honda Civic (2021)"], src: ["civic/F006", { s: "civic_type_r/F006", prefix: "Type R" }], bodyType: "hatchback" },
    ],
  },
];

// ------------------------------------------------------------------ Batch 2
MODELS.push(
  {
    ...honda,
    file: "honda-cr-v",
    model: "CR-V",
    tagline: t("Practical, comfortable family SUV", "ප්‍රායෝගික, සුවපහසු පවුලේ SUV රථය", "நடைமுறையான, வசதியான குடும்ப SUV"),
    gens: [
      { code: "RD1", commons: ["Honda CR-V (1st generation)"], src: ["cr-v/F001"], bodyType: "suv" },
      { code: "RD4", commons: ["Honda CR-V (2nd generation)"], src: ["cr-v/F002"], bodyType: "suv" },
      { code: "RE", commons: ["Honda CR-V (3rd generation)"], src: ["cr-v/F003"], bodyType: "suv" },
      { code: "RM", commons: ["Honda CR-V (4th generation)"], src: ["cr-v/F004"], bodyType: "suv" },
      { code: "RW", commons: ["Honda CR-V (5th generation)","Honda CR-V (5th generation) hybrid"], src: ["cr-v/F005"], bodyType: "suv" },
      // RS: the e:HEV (RS5 / RS6) and the hydrogen e:FCEV (ZC8)
      { code: "RS", commons: ["Honda CR-V (6th generation)","Honda CR-V (6th generation) hybrid"], src: ["cr-v/F006", { s: "cr_v_e_fcev/F001", prefix: "e:FCEV" }], bodyType: "suv" },
    ],
  },
  {
    ...honda,
    file: "honda-insight",
    model: "Insight",
    tagline: t("Economical hybrid car", "ඉන්ධන පිරිමසින හයිබ්‍රිඩ් රථය", "எரிபொருள் சிக்கனமான ஹைப்ரிட் கார்"),
    gens: [
      { code: "ZE1", commons: ["Honda Insight (ZE1)"], src: ["insight/F001"], bodyType: "coupe" },
      { code: "ZE2", commons: ["Honda Insight (ZE2)","Honda Insight (ZE2 facelift)"], src: ["insight/F002"], bodyType: "hatchback" },
      { code: "ZE4", commons: ["Honda Insight (ZE4)"], src: ["insight/F003"], bodyType: "sedan" },
      // 2026–: the electric Insight (RM7)
      { code: "RM7", commons: ["Honda Insight (SUV)"], src: ["insight/F004"], bodyType: "suv" },
    ],
  },
  {
    ...honda,
    file: "honda-freed",
    model: "Freed",
    tagline: t("Compact, practical people carrier", "සංයුක්ත, ප්‍රායෝගික මගී රථය", "சிறிய, நடைமுறையான பயணிகள் வாகனம்"),
    gens: [
      // GB3: the Freed, Freed Hybrid (GP3) and the Freed Spike (+ Spike Hybrid)
      {
        code: "GB3", commons: ["Honda Freed (1st generation)","Honda Freed Hybrid (1st generation)","Honda Freed Spike"],
        src: ["freed/F001", { s: "freed_hybrid/F001", prefix: "Hybrid" }, { s: "freed_spike/F001", prefix: "Spike" }, { s: "freed_spike_hybrid/F001", prefix: "Spike Hybrid" }],
        bodyType: "minivan",
      },
      // GB5: the Freed and the Freed+ (the Spike's successor)
      { code: "GB5", commons: ["Honda Freed (2nd generation)","Honda Freed Hybrid (2nd generation)","Honda Freed +"], src: ["freed/F002", { s: "freed_plus/F001", prefix: "Freed+" }], bodyType: "minivan" },
      { code: "GT", commons: ["Honda Freed (3rd generation)","Honda Freed Hybrid (3rd generation)"], src: ["freed/F003"], bodyType: "minivan" },
    ],
  },
  {
    ...honda,
    file: "honda-shuttle",
    model: "Shuttle",
    aliases: ["Fit Shuttle"],
    tagline: t("Roomy, economical small wagon", "ඉඩකඩ සහිත, ඉන්ධන පිරිමසින කුඩා වැගන් රථය", "இடவசதியான, எரிபொருள் சிக்கனமான சிறிய வேகன்"),
    gens: [
      // 2011–2015: sold as the Fit Shuttle (GG7 / GG8) and Fit Shuttle Hybrid (GP2)
      { code: "GG", commons: ["Honda Fit Shuttle","Honda Fit Shuttle Hybrid"], src: ["fit_shuttle/F001", { s: "fit_shuttle_hybrid/F001", prefix: "Hybrid" }], bodyType: "wagon", localName: "GP2" },
      { code: "GK", commons: ["Honda Shuttle (2015)","Honda Shuttle Hybrid"], src: ["shuttle/F001"], bodyType: "wagon", localName: "GP7" },
    ],
  },
);
