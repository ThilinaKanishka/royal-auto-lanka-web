/**
 * ============================================================================
 *  VEHICLE ASSISTANT — WORD LISTS (synonyms)
 * ============================================================================
 *  Every word the assistant understands lives in this file. To teach it a new
 *  word, add it to the right list and save. Words are matched without capital
 *  letters, and English-letter words also match with small spelling mistakes.
 *
 *  - English and Singlish/Tanglish (English letters): whole words or phrases,
 *    e.g. "fuel", "km kiyada".
 *  - Sinhala and Tamil letters: found anywhere in the question, so word
 *    endings don't matter, e.g. "ටයර්" also matches "ටයර්වල".
 *  - `weak` words only count when nothing stronger is found (e.g. "kiyada" is
 *    "how much" but also "km kiyada").
 *
 *  The admin can add more words in Admin → Assistant → Synonyms (they are
 *  added to these lists, nothing here needs to change).
 * ============================================================================
 */

export const INTENTS = [
  "fuel_economy",
  "engine",
  "power",
  "transmission",
  "drive",
  "tyres",
  "dimensions",
  "weight",
  "seats",
  "boot",
  "colours",
  "model_code",
  "feature",
  "grades",
  "compare",
  "price",
  "chassis_year",
  "stock",
  "inventory",
  "brand_new",
  "overview",
  "faq_hours",
  "faq_location",
  "faq_phone",
  "faq_test_drive",
  "faq_sell",
  "greeting",
  "thanks",
] as const;
export type Intent = (typeof INTENTS)[number];

/** Intents answered from a model's spec data. */
export const SPEC_INTENTS: readonly Intent[] = [
  "fuel_economy",
  "engine",
  "power",
  "transmission",
  "drive",
  "tyres",
  "dimensions",
  "weight",
  "seats",
  "boot",
  "colours",
  "model_code",
  "feature",
  "grades",
  "price",
  "overview",
];
export const FAQ_INTENTS: readonly Intent[] = ["faq_hours", "faq_location", "faq_phone", "faq_test_drive", "faq_sell"];

/** Intents the admin can add words to (the rest are worked out, not typed). */
export const EDITABLE_INTENTS: readonly Intent[] = INTENTS.filter((i) => i !== "feature" && i !== "overview");

export type WordList = { words: string[]; weak?: string[] };

export const INTENT_WORDS: Record<Intent, WordList> = {
  fuel_economy: {
    words: [
      "fuel", "fuel economy", "fuel consumption", "economy", "consumption", "mileage", "milage", "mpg", "kmpl", "km per litre",
      "km per liter", "km per l", "kilometres per litre", "efficiency", "fuel efficiency", "petrol consumption", "average",
      "fule", "feul", "fual", "fuell",
      // Singlish
      "km kiyada", "km keeyada", "kiyada yanne", "kiyak yanawada", "kiyak yanne", "kiyak duwanawada", "litareta", "litreta",
      "liter ekata", "litre ekata", "lita ekata", "thel", "tel", "fuel kiyada", "fuel ekka", "average eka", "milage eka",
      // Tanglish
      "evvalavu km", "mileage enna",
      // Sinhala
      "ඉන්ධන", "තෙල්", "ලීටරයට", "ලීටර් එකට", "කිලෝමීටර්", "මයිලේජ්", "ඇවරේජ්", "පිරිමැසුම", "පෙට්‍රල් පරිභෝජනය",
      // Tamil
      "எரிபொருள்", "மைலேஜ்", "லிட்டருக்கு", "லிட்டர்", "பெட்ரோல் செலவு", "சிக்கனம்",
    ],
  },
  engine: {
    words: [
      "engine", "engin", "enjin", "cc", "capacity", "engine capacity", "displacement", "engine code", "motor", "engine size",
      "cylinder", "cylinders", "litre engine",
      "engine eka", "cc kiyada", "cc keeyada", "cc ekka", "cc eka",
      "එන්ජිම", "එන්ජින්", "සීසී", "ධාරිතාව", "එන්ජිමේ",
      "இயந்திரம்", "எஞ்சின்", "என்ஜின்", "சிசி", "கொள்ளளவு",
    ],
  },
  power: {
    words: [
      "power", "hp", "horsepower", "horse power", "bhp", "ps", "kw", "torque", "nm", "pickup", "pick up", "performance",
      "power eka", "power kiyada", "pawar",
      "බලය", "අශ්වබල", "ටෝක්", "පවර්",
      "சக்தி", "குதிரைத்திறன்", "டார்க்", "பவர்",
    ],
  },
  transmission: {
    words: [
      "transmission", "transmision", "gear", "gears", "gearbox", "gear box", "automatic", "manual", "cvt", "auto gear",
      "tiptronic", "speed gear", "auto or manual", "gear system",
      "gear eka", "auto da", "manual da", "gear ekka",
      "ගියර්", "ගියර් පෙට්ටිය", "ස්වයංක්‍රීය", "ඔටෝ", "මැනුවල්",
      "கியர்", "கியர்பாக்ஸ்", "டிரான்ஸ்மிஷன்", "ஆட்டோமேட்டிக்", "மேனுவல்",
    ],
  },
  drive: {
    words: [
      "2wd", "4wd", "awd", "4x4", "4x2", "four wheel", "4 wheel drive", "four wheel drive", "all wheel drive", "all wheel",
      "drive type", "2 wheel drive", "two wheel drive", "fwd", "rwd", "front wheel drive", "rear wheel drive", "drivetrain",
      "4wd da", "four by four",
      "රෝද හතරේ", "4 රෝද", "රෝද ධාවන", "ෆෝ වීල්",
      "நான்கு சக்கர", "4 சக்கர", "டிரைவ்",
    ],
  },
  tyres: {
    words: [
      "tyre", "tyres", "tire", "tires", "tyer", "tyers", "tayar", "taiyar", "tyre size", "tire size", "wheel size", "wheel",
      "wheels", "rim", "rims", "rim size", "inch", "inches",
      "tyre eka", "tyre size eka", "rim eka",
      "ටයර්", "ටයරය", "රිම්", "රෝද ප්‍රමාණය", "වීල්",
      "டயர்", "டயர்கள்", "சக்கரம்", "ரிம்", "வீல்",
    ],
  },
  dimensions: {
    words: [
      "dimension", "dimensions", "length", "width", "height", "wheelbase", "wheel base", "how big", "how long",
      "how wide", "how tall", "measurements", "lenght", "hight",
      "loku da", "dige", "palala", "usa",
      "දිග", "පළල", "උස", "ප්‍රමාණය", "මිනුම්",
      "நீளம்", "அகலம்", "உயரம்", "அளவு", "பரிமாணம்",
    ],
    // "size" alone is weak: "tyre size", "boot size" and "engine size" are other questions
    weak: ["size"],
  },
  weight: {
    words: ["weight", "weigh", "kg", "kilos", "heavy", "how heavy", "kerb weight", "curb weight", "bara", "බර", "எடை"],
  },
  seats: {
    words: [
      "seats", "seat", "seating", "seater", "seating capacity", "how many people", "how many passengers", "passengers",
      "kiyadenekta", "kiya denekta", "kiyadenek", "seats kiyada", "kattiya kiyada",
      "ආසන", "ආසන ගණන", "සීට්", "කී දෙනෙක්", "කීදෙනෙක්",
      "இருக்கைகள்", "இருக்கை", "சீட்", "எத்தனை பேர்",
    ],
  },
  boot: {
    words: [
      "boot", "boot space", "trunk", "luggage", "cargo", "dicky", "dickey", "diggy", "dikki", "boot size", "luggage space",
      "boot eka", "dicky eka",
      "බූට්", "ඩිකී", "ඩිකිය", "බඩු ඉඩ",
      "பூட்", "டிக்கி", "லக்கேஜ்", "சரக்கு இடம்",
    ],
  },
  colours: {
    words: [
      "colour", "colours", "color", "colors", "colur", "paint", "paint colour", "body colour", "kalar", "kalaya",
      "colour eka", "colors monawada", "pata", "paata",
      "වර්ණ", "පාට", "කලර්", "වර්ණය",
      "நிறம்", "நிறங்கள்", "கலர்", "வண்ணம்",
    ],
  },
  model_code: {
    words: [
      "model code", "katashiki", "type code", "frame code", "model number", "chassis code", "model codes", "code",
      "model code eka", "code eka",
      "මොඩල් කේතය", "කේතය", "කෝඩ්",
      "மாடல் குறியீடு", "குறியீடு", "கோட்",
    ],
  },
  feature: { words: [] },
  grades: {
    words: [
      "grades", "grade", "trims", "trim", "trim levels", "packages", "versions", "variants", "which grades", "grade list",
      "grade monawada", "grades monawada", "grade kiyak", "grade eka",
      "ග්‍රේඩ්", "ග්‍රේඩ්ස්", "වර්ග",
      "கிரேடு", "கிரேட்", "வகைகள்",
    ],
  },
  compare: {
    words: [
      "compare", "comparison", "compair", "campare", "vs", "versus", "difference", "differences", "better", "which is better",
      "wenasa", "wenasakam", "wenas", "sasandanaya", "hoda", "hodada", "honda mokadda", "eka hodada", "mokada hoda",
      "සංසන්දනය", "සසඳන්න", "වෙනස", "හොඳද", "හොඳ මොකද", "හොඳම",
      "ஒப்பிடு", "ஒப்பீடு", "வித்தியாசம்", "சிறந்தது", "எது சிறந்த",
    ],
    weak: ["or", "between", "against"],
  },
  price: {
    words: [
      "price", "prices", "prise", "cost", "value", "market price", "market value", "rate", "lakhs", "lakh",
      "million", "millions", "budget", "worth",
      "gana", "ganan", "ganana", "gaana", "lakshe", "laksha", "lakshaya", "milak", "milay", "mila", "kochchara", "gana kiyada", "ganan kiyada", "price eka",
      "vilai",
      "මිල", "ගණන", "වටිනාකම", "ලක්ෂ", "මිලියන",
      "விலை", "மதிப்பு", "லட்சம்",
    ],
    weak: ["kiyada", "keeyada", "kiyak", "how much", "evvalavu", "evlo", "කීයද", "කීයක්", "எவ்வளவு"],
  },
  chassis_year: {
    words: [
      "manufacture year", "manufactured", "made year", "year of manufacture", "yom", "build year", "built year", "which year",
      "chassis number", "chassis no", "frame number", "chassis", "chasis", "chassi", "production year", "made in",
      "awurudda", "auruddha", "awurudu", "hadapu", "hadapu awurudda", "year eka",
      "අවුරුද්ද", "නිෂ්පාදිත වර්ෂය", "චැසි", "වර්ෂය", "හැදූ",
      "ஆண்டு", "தயாரிப்பு ஆண்டு", "சேசிஸ்", "சாசி",
    ],
  },
  stock: {
    words: [
      "stock", "in stock", "available", "availability", "do you have", "have you got", "for sale", "on sale", "sell me",
      "inventory", "purchase",
      "thiyenawada", "tiyenawada", "thiyanawada", "thiyenwada", "tiyanawada", "thiyeda", "innawada", "ganna puluwanda",
      "wikunanna thiyenawada", "stock eke", "stock da", "irukka", "irukkiradha", "kidaikkuma",
      "තියෙනවද", "තියනවද", "තිබේද", "ඇත්ද", "විකිණීමට", "ස්ටොක්", "ගන්න පුළුවන්ද",
      "இருக்கிறதா", "இருக்கா", "கிடைக்குமா", "விற்பனைக்கு", "ஸ்டாக்",
    ],
    weak: ["buy", "any", "got", "ganna", "gann", "ganna puluwan", "showroom"],
  },
  // "What vehicles do you have?" (no model named). Filters in the question
  // (brand, car/SUV/van, hybrid, budget, year) are read from INVENTORY_WORDS below.
  inventory: {
    words: [
      "what vehicles", "what cars", "which vehicles", "which cars", "what vehicles do you have", "what cars do you have",
      "what do you have", "what have you got", "available cars", "available vehicles", "cars available", "vehicles available",
      "vehicles for sale", "cars for sale", "your stock", "current stock", "stock list", "all vehicles", "all cars",
      "your vehicles", "your cars", "show me cars", "show me vehicles", "list of vehicles", "list of cars",
      // Singlish
      "thiyena wahana", "thiyena wahna", "thiyna wahana", "thiyna wahna", "thiyena vahana", "thiyena cars", "thiyena car",
      "thiyena kar", "tiyena wahana", "wahana monawada", "wahana mokada", "monawada thiyenne", "mokada thiyenne",
      "mokakda thiyenne", "monawada thiyena", "monwda thiyena", "mokada thiyena", "stock eke thiyena", "stock eke monawada",
      "stock eke mokada", "wikunanna thiyena", "wikunanna thiyena wahana", "wikunanna thiyenne",
      // Tanglish
      "enna vehicles irukku", "enna car irukku", "enna cars irukku", "enna vaganam",
      // Sinhala
      "තියෙන වාහන", "තියන වාහන", "විකුණන්න තියෙන", "විකිණීමට ඇති", "වාහන මොනවද", "මොනවද තියෙන්නේ", "මොකද තියෙන්නේ",
      "මොනවද තියෙන", "ඇති වාහන", "තියෙන කාර්",
      // Tamil
      "என்ன வாகனங்கள்", "என்ன வாகனம்", "வாகனங்கள் உள்ளன", "என்ன கார்கள்", "கார்கள் உள்ளன", "விற்பனைக்கு உள்ள", "என்ன வண்டி",
    ],
  },
  // Brand new or unregistered vehicles: we sell only quality used vehicles
  brand_new: {
    words: [
      "brand new", "brandnew", "unregistered", "unregister", "un registered", "non registered", "not registered", "unreg",
      "zero mileage", "zero km", "0km", "0 km", "showroom new",
      "aluthma", "aluthma wahana", "aluth wahana", "aluth wahna", "aluth car", "brand new ekak", "register nokarapu",
      "register karapu nathi",
      "brand new vandi", "puthu vandi",
      "අලුත්ම", "බ්‍රෑන්ඩ් නිව්", "බ්‍රෑන්ඩ් නිව", "ලියාපදිංචි නොකළ", "රෙජිස්ටර් නොකළ", "අලුත් වාහන", "අලුත් කාර්",
      "புத்தம் புதிய", "பிராண்ட் நியூ", "பதிவு செய்யப்படாத", "புதிய வாகனம்", "புதிய வாகனங்கள்", "புதிய கார்",
    ],
  },
  overview: {
    words: ["specs", "spec", "specification", "specifications", "details", "info", "information", "about", "review", "features"],
  },
  faq_hours: {
    words: [
      "open", "opening", "opening hours", "hours", "open today", "closing", "close", "closed", "working hours", "business hours",
      "timing", "what time", "sunday", "poya",
      "kiyatada", "kiyata da", "arinne", "wahanne", "open da", "welawa", "kochchara welawata", "kochchara welawada", "welawata",
      "විවෘත", "වේලාව", "වසන", "අරින්නේ", "වහන්නේ", "කීයටද",
      "திறக்கும்", "நேரம்", "மூடும்", "திறந்திருக்கும்",
    ],
  },
  faq_location: {
    words: [
      "where", "location", "address", "directions", "direction", "map", "located", "find you", "your place", "come",
      "koheda", "kohenda", "thiyenne koheda", "location eka", "address eka", "enga",
      "කොහෙද", "ලිපිනය", "ස්ථානය", "පිහිටීම",
      "எங்கே", "முகவரி", "இடம்", "எங்கு",
    ],
  },
  faq_phone: {
    words: [
      "phone", "phone number", "number", "call", "contact", "telephone", "mobile", "hotline", "tel no", "contact number",
      "number eka", "call karanna", "phone eka",
      "දුරකථන", "අංකය", "ඇමතුම්", "කෝල්", "නොම්මරය",
      "தொலைபேசி", "எண்", "அழைப்பு", "போன்",
    ],
  },
  faq_test_drive: {
    words: [
      "test drive", "testdrive", "test run", "try the car", "drive it", "test driving",
      "test drive ekak", "test drive karanna",
      "ටෙස්ට් ඩ්‍රයිව්", "පරීක්ෂණ ධාවනය",
      "டெஸ்ட் டிரைவ்", "சோதனை ஓட்டம்",
    ],
  },
  faq_sell: {
    words: [
      "sell my car", "sell my vehicle", "sell my", "buy my car", "buy my vehicle", "trade in", "trade-in", "exchange", "sell car",
      "wikunanna", "wikunna", "wikunanawa", "maru karanna", "exchange karanna", "denna one",
      "විකුණන්න", "විකිණීම", "හුවමාරු", "මාරු කරන්න",
      "விற்க", "விற்பனை செய்ய", "மாற்று",
    ],
  },
  greeting: {
    words: ["hi", "hello", "hey", "helo", "hallo", "good morning", "good evening", "ayubowan", "vanakkam", "ආයුබෝවන්", "හලෝ", "வணக்கம்"],
  },
  thanks: {
    words: ["thanks", "thank you", "thank", "thx", "isthuthi", "sthuthi", "stuti", "nandri", "ස්තූතියි", "ස්තුතියි", "நன்றி"],
  },
};

/**
 * Feature words. The key is the feature key used in the specs (Admin → Models
 * & grades). A group key (e.g. `airbags`) asks about several features at once.
 * The feature's own name in the database (EN / SI / TA) is always understood
 * too, so only extra words are needed here.
 */
export const FEATURE_GROUPS: Record<string, string[]> = {
  airbags: ["airbag_driver", "airbag_passenger", "airbag_side", "airbag_curtain"],
  safety_pack: ["collision_mitigation", "lane_assist", "auto_high_beam", "pedal_misapplication"],
};

export const FEATURE_WORDS: Record<string, string[]> = {
  airbags: ["airbag", "airbags", "air bag", "air bags", "airbg", "එයාර්බෑග්", "එයාබෑග්", "ஏர்பேக்"],
  airbag_driver: ["driver airbag"],
  airbag_passenger: ["passenger airbag"],
  airbag_side: ["side airbag", "side airbags"],
  airbag_curtain: ["curtain airbag", "curtain airbags", "curtain shield"],
  safety_pack: ["toyota safety sense", "safety sense", "tss", "safety package", "smart assist", "honda sensing", "intelligent safety shield"],
  abs: ["abs", "anti lock", "antilock", "anti lock brakes"],
  brake_assist: ["brake assist", "ba"],
  stability_control: ["vsc", "esc", "esp", "stability control", "vehicle stability", "vdc"],
  traction_control: ["traction control", "trc", "tcs"],
  collision_mitigation: ["pre collision", "precollision", "pre crash", "auto brake", "auto braking", "emergency braking", "aeb", "collision", "pcs", "crash prevention"],
  lane_assist: ["lane assist", "lane keep", "lane keeping", "lane departure", "lane"],
  pedal_misapplication: ["pedal misapplication", "pedal assist", "wrong pedal"],
  auto_high_beam: ["auto high beam", "high beam assist", "automatic high beam"],
  push_start: ["push start", "push button start", "push to start", "pushstart", "start button", "push", "පුෂ් ස්ටාර්ට්", "පුෂ්", "புஷ் ஸ்டார்ட்"],
  keyless_entry: ["keyless", "keyless entry", "smart key", "smart entry", "smartkey", "smart entry", "ස්මාර්ට් කී", "ஸ்மார்ட் கீ"],
  rear_camera: [
    "reverse camera", "reversing camera", "back camera", "rear camera", "rear view camera", "reverse cam", "back cam",
    "parking camera", "camera", "reverse camara", "camara", "රිවර්ස් කැමරා", "කැමරා", "ரிவர்ஸ் கேமரா", "கேமரா",
  ],
  cruise_control: ["cruise", "cruise control", "crusie", "ක්‍රූස්", "குரூஸ்"],
  adaptive_cruise: ["adaptive cruise", "radar cruise", "acc", "adaptive cruise control"],
  front_seat_heaters: ["seat heater", "seat heaters", "heated seats", "heated seat"],
  parking_sensors: ["parking sensor", "parking sensors", "reverse sensor", "reverse sensors", "sensors", "clearance sonar", "සෙන්සර්", "சென்சார்"],
  idle_stop: ["idle stop", "start stop", "auto stop", "eco idle", "stop start"],
  leather_seats: ["leather", "leather seats", "leather seat", "ලෙදර්", "தோல் இருக்கை"],
  power_driver_seat: ["power seat", "electric seat", "power driver seat", "electric driver seat"],
  alloy_wheels: ["alloy", "alloys", "alloy wheels", "alloy wheel", "mag wheels", "aloy", "ඇලෝයි", "ඇලෝයි වීල්", "அலாய்"],
  isofix: ["isofix", "child seat", "baby seat"],
  rear_entertainment: ["rear screen", "rear monitor", "flip down", "rear entertainment", "rear tv"],
  hid_headlamps: ["hid", "xenon", "hid lights", "hid headlights"],
  navigation: ["navigation", "nav", "gps", "navi", "sat nav", "map system", "නැවිගේෂන්", "நேவிகேஷன்"],
  power_sliding_doors: ["sliding door", "sliding doors", "power slide", "power sliding door", "auto door", "auto doors"],
  blind_spot_monitor: ["blind spot", "bsm", "blind spot monitor"],
  parking_assist: ["parking assist", "self parking", "auto park", "auto parking", "park assist"],
  power_back_door: ["power tailgate", "power back door", "power boot", "auto tailgate", "electric tailgate"],
  third_row_seats: ["third row", "3rd row", "third row seats", "7 seats", "7 seater", "seven seater", "8 seater"],
  center_diff_lock: ["diff lock", "differential lock", "centre diff lock", "center diff lock"],
  downhill_assist: ["downhill assist", "hill descent", "downhill"],
  power_windows: ["power windows", "power window", "electric windows", "auto windows"],
  auto_air_conditioning: ["climate control", "auto ac", "auto a/c", "auto air con", "digital ac", "auto aircon", "climate", "ක්ලයිමට් කන්ට්‍රෝල්"],
  privacy_glass: ["privacy glass", "tinted glass", "tint", "dark glass"],
  sunroof: ["sunroof", "sun roof", "moonroof", "moon roof", "panoramic roof", "සන්රූෆ්", "சன்ரூஃப்"],
  rear_spoiler: ["spoiler", "rear spoiler"],
  roof_rails: ["roof rails", "roof rail", "roof rack"],
  front_fog_lamps: ["fog lamps", "fog lights", "fog lamp", "fog light", "fog", "ෆොග් ලයිට්", "பனி விளக்கு"],
};

/**
 * Extra names people use for a model (key: the model's web address, e.g.
 * "toyota-corolla-axio"). The model name itself, its chassis codes and Sri
 * Lankan names are always understood; "Corolla Axio" is also found as "Axio".
 */
export const MODEL_WORDS: Record<string, string[]> = {
  "toyota-vitz": ["විට්ස්", "විට්ස්", "விட்ஸ்", "வித்ஸ்", "vits", "wits"],
  "toyota-aqua": ["ඇක්වා", "අක්වා", "அக்வா"],
  "toyota-corolla-axio": ["axio", "ඇක්සියෝ", "ඇක්සියො", "அக்சியோ"],
  "toyota-corolla-fielder": ["fielder", "filder", "ෆීල්ඩර්", "ஃபீல்டர்"],
  "toyota-premio": ["ප්‍රීමියෝ", "ප්‍රිමියෝ", "பிரீமியோ"],
  "toyota-allion": ["ඇලියන්", "ඇලියොන්", "அலியன்"],
  "toyota-prius": ["ප්‍රියස්", "පියුස්", "ப்ரியஸ்", "பிரியஸ்"],
  "toyota-land-cruiser-prado": ["prado", "ප්‍රාඩෝ", "பிராடோ"],
  "toyota-land-cruiser": ["landcruiser", "lc", "ලෑන්ඩ් ක්‍රූසර්"],
  "toyota-hiace": ["හයිඒස්", "ஹைஏஸ்"],
  "toyota-raize": ["රයිස්", "ரைஸ்"],
  "toyota-yaris": ["යාරිස්", "யாரிஸ்"],
  "toyota-passo": ["පාසෝ", "பாஸோ"],
  "toyota-c-hr": ["chr", "c hr"],
  "toyota-mark-ii": ["mark 2", "mark2", "markii"],
  "toyota-mark-x": ["markx"],
  "toyota-hilux": ["හයිලක්ස්", "ஹைலக்ஸ்"],
  "toyota-noah": ["නෝවා", "நோவா"],
  "toyota-voxy": ["වොක්සි", "வொக்ஸி"],
  "nissan-sunny": ["සනී", "சன்னி"],
  "nissan-leaf": ["ලීෆ්", "லீஃப்"],
  "nissan-march": ["මාර්ච්", "மார்ச்"],
  "nissan-note": ["නෝට්", "நோட்"],
  "nissan-skyline": ["ස්කයිලයින්"],
};

/** Models whose name is also a common word: only found when the brand is in the question too. */
export const COMMON_WORD_MODELS = new Set([
  "every", "today", "move", "life", "city", "march", "rise", "rush", "cast", "wake", "tank", "stream", "zest", "spike",
  "that", "mira", "roomy", "ad", "will", "porte", "platz", "regius", "corsa", "carina", "succeed",
]);

/** Popular models in Sri Lanka win a tie between two equally close spellings. */
export const POPULAR_MODELS = [
  "toyota-vitz", "toyota-aqua", "toyota-corolla-axio", "toyota-premio", "toyota-allion", "toyota-prius", "toyota-yaris",
  "toyota-raize", "toyota-corolla-fielder", "toyota-land-cruiser-prado", "toyota-hiace", "nissan-sunny", "nissan-leaf",
  "toyota-passo", "toyota-c-hr", "nissan-march", "nissan-note",
];

/** Words that make a question a "which grades have …" question. */
export const WHICH_GRADES_WORDS = [
  "which grades", "which grade", "what grades", "which trims", "which version", "which versions", "all grades", "grades have",
  "mona grade", "mona grades", "monada", "kumana grade", "kumana", "ewa monada",
  "කුමන ග්‍රේඩ්", "මොන ග්‍රේඩ්", "මොන", "කුමන",
  "எந்த கிரேடு", "எந்த", "எவை",
];

/** Singlish words (Sinhala in English letters). Used to answer in Sinhala. */
export const SINGLISH_MARKERS = new Set([
  "ekka", "eke", "ekak", "eka", "kiyada", "keeyada", "kiyak", "thiyenawada", "tiyenawada", "thiyanawada", "thiyenwada",
  "tiyanawada", "thiyeda", "mokakda", "mokadda", "mokada", "kohomada", "monawada", "mona", "monada", "koheda", "kohenda",
  "kawda", "hoda", "hodada", "naththam", "nadda", "nedda", "puluwanda", "puluwan", "ganna", "denna", "wikunanna", "wikunna",
  "mata", "mage", "api", "oya", "oyage", "oyala", "da", "neda", "tiyenne", "thiyenne", "gana", "ganan", "milak", "milay",
  "yanne", "yanawa", "yanawada", "wenasa", "wenas", "ewa", "meka", "wage", "ayubowan", "isthuthi", "sthuthi", "kiyatada",
  "arinne", "wahanne", "awurudda", "auruddha", "hadapu", "kiyadenekta", "innawada", "kumana", "litareta", "litreta",
  "thel", "palala", "dige", "bara", "pata", "kalaya", "welawa", "karanna", "kiyanna", "dan", "dang", "hari",
  // everyday Singlish (also keeps these words from being read as other words with a spelling mistake,
  // e.g. "gann" is "ganna" (buy), not "gana" (price); "wahana" is not "wahanne" (closing time))
  "monwda", "monawda", "monawa", "thiyena", "thiyna", "tiyena", "tiyenawa", "thiyenawa", "thiyanawa", "thiyana", "gawa",
  "langa", "laga", "gann", "gan", "wahana", "wahna", "vahana", "wahanaya", "wahanayak", "wahan", "kar", "karr", "kochchara",
  "kochara", "lakshe", "laksha", "lakshaya", "ekata", "oyalage", "aluth", "aluthma", "adu", "wadi", "wage", "witharai",
  "pamana", "athule", "passe", "kalin", "machan", "machang", "aiya", "ayya", "bn", "bung", "malli", "akke",
]);

/** Friendly words ("machan", "aiya", "bn") that are skipped when looking for what was asked. */
export const FRIENDLY_WORDS = new Set(["machan", "machang", "machn", "aiya", "ayya", "aiye", "bn", "bung", "bro", "malli", "akke", "nangi", "sir", "madam"]);

/** Tamil in English letters. */
export const TANGLISH_MARKERS = new Set([
  "enna", "evvalavu", "irukka", "irukkiradha", "vilai", "enga", "epdi", "eppadi", "vanakkam", "nandri", "sollunga", "venum",
  "kidaikkuma", "irukku", "ethu", "evlo", "yenna",
]);

/** Plain English words that show the question is in English. */
export const ENGLISH_MARKERS = new Set([
  "what", "whats", "is", "the", "how", "does", "do", "have", "has", "which", "where", "when", "can", "you", "your", "are",
  "much", "many", "of", "for", "with", "and", "tell", "me", "show", "please", "about", "it", "there", "i", "my", "want",
  "need", "price", "compare", "between", "size", "open", "available", "cars", "vehicles", "under", "below", "sale",
]);

/** Words that never name a model (they are skipped when looking for a model name). */
export const STOP_WORDS = new Set([
  "spare", "parts", "service", "center", "centre", "leasing", "lease", "loan", "insurance",
  ...ENGLISH_MARKERS,
  ...SINGLISH_MARKERS,
  ...TANGLISH_MARKERS,
  "a", "an", "or", "vs", "in", "on", "to", "at", "by", "be", "this", "that", "these", "those", "any", "some", "pls", "plz",
  "per", "km", "l", "car", "cars", "vehicle", "vehicles", "model", "models", "grade", "grades", "version", "new", "old",
  "used", "year", "years", "type", "get", "give", "need", "like", "know", "than", "more", "less", "best", "good", "also",
  "what", "with", "will", "would", "should", "could", "from", "into", "only", "just", "then", "them", "they", "their",
  "here", "now", "today", "brand", "make", "car's", "its", "both", "all", "between", "kar", "suv", "van", "vans", "jeep",
  "hybrid", "lakhs", "lakh", "million", "sir", "bro", "nangi", "madam", "machn", "aiye",
]);

/**
 * "What vehicles do you have?": the words that make a question a stock
 * question when no model is named, and the filters read from it. Latin
 * entries are whole words or phrases; Sinhala and Tamil entries are found
 * anywhere in the question.
 */
export const INVENTORY_WORDS = {
  /** a word for "vehicle" */
  nouns: [
    "wahana", "wahna", "vahana", "wahanaya", "wahanayak", "wahan", "vehicle", "vehicles", "vehicals", "vehical", "car", "cars",
    "kar", "karr", "vaganam", "vahanam", "vandi", "motor car",
    "වාහන", "කාර්", "කාරය", "வாகன", "கார்", "வண்டி",
  ],
  /** "what", "have", "available", "can I buy" */
  asks: [
    "what", "which", "have", "got", "available", "stock", "sale", "show", "list", "any", "buy", "sell",
    "monawada", "monwda", "monawda", "mokada", "mokakda", "mokadda", "mona", "monada", "thiyenawada", "thiyena", "thiyna",
    "tiyena", "tiyenawa", "thiyenawa", "thiyenne", "tiyenne", "thiyanawa", "thiyana", "thiyeda", "gawa", "langa", "laga",
    "ganna", "gann", "ganna puluwan", "innawa", "innawada", "wikunanna", "irukku", "irukka", "enna", "ullathu", "kidaikkum",
    "මොනවද", "මොකද", "තියෙන", "තියන", "ඇති", "ළඟ", "ගාව", "ගන්න", "විකිණීමට", "විකුණන්න",
    "என்ன", "உள்ளன", "உள்ள", "இருக்கு", "இருக்கிற", "கிடைக்கும்", "விற்பனைக்கு", "எந்த",
  ],
  body: {
    car: ["car", "cars", "kar", "karr", "sedan", "sedans", "saloon", "hatchback", "hatchbacks", "hatch", "කාර්", "සෙඩාන්", "கார்"],
    suv: ["suv", "suvs", "jeep", "jeeps", "crossover", "4x4 jeep", "ජීප්", "එස්යූවී", "எஸ்யூவி", "ஜீப்"],
    van: ["van", "vans", "minivan", "minivans", "mpv", "family van", "වෑන්", "வேன்"],
    pickup: ["pickup", "pick up", "pickups", "cab", "double cab", "single cab", "පිකප්", "කැබ්", "பிக்கப்"],
  },
  fuel: {
    hybrid: ["hybrid", "hybrids", "hybird", "haibrid", "hybrid cars", "හයිබ්‍රිඩ්", "හයිබ්රිඩ්", "ஹைப்ரிட்"],
    electric: ["electric", "ev", "evs", "electric car", "electric cars", "විදුලි", "ඉලෙක්ට්‍රික්", "மின்சார", "எலக்ட்ரிக்"],
    diesel: ["diesel", "disel", "deisel", "ඩීසල්", "டீசல்"],
    petrol: ["petrol", "gasoline", "පෙට්‍රල්", "பெட்ரோல்"],
  },
  /** money units: the number before or after is in lakhs, millions or crores */
  lakh: ["lakh", "lakhs", "lak", "laks", "lac", "lacs", "lakshe", "laksha", "lakshaya", "lks", "lk", "ලක්ෂ", "லட்ச", "லட்சம்"],
  million: ["million", "millions", "milion", "mn", "mil", "මිලියන", "மில்லியன்"],
  crore: ["crore", "crores", "kodi", "koti", "kotiya", "කෝටි", "கோடி"],
  rupees: ["rs", "rupees", "rupee", "lkr", "රු", "රුපියල්", "ரூ", "ரூபாய்"],
  /** budget or year direction */
  max: [
    "under", "below", "less", "less than", "within", "max", "maximum", "upto", "up to", "budget", "cheaper", "adu", "aduwen",
    "athule", "yatathe", "ta adu", "kulla", "අඩු", "ඇතුළත", "යටතේ", "අඩුවෙන්", "குறைவான", "குறைவு", "க்குள்", "கீழ்",
  ],
  min: ["over", "above", "more than", "minimum", "min", "plus", "wadi", "ta wadi", "uda", "වැඩි", "மேல்", "அதிகம்"],
  around: ["around", "about", "approximately", "approx", "roughly", "near", "wage", "witharai", "pamana", "වගේ", "පමණ", "විතර", "சுமார்", "அளவில்", "கிட்ட"],
  after: [
    "after", "newer", "later", "onwards", "onward", "upwards", "plus", "above", "or newer", "passe", "passata", "ta passe",
    "wadi", "පස්සේ", "පසු", "වැඩි", "பிறகு", "மேல்", "பின்",
  ],
  before: ["before", "older", "below", "kalin", "ta kalin", "කලින්", "පෙර", "முன்", "முந்தைய"],
} as const;

/** Example questions shown when nothing matched (per language). */
export const EXAMPLE_QUESTIONS: Record<"en" | "si" | "ta", string[]> = {
  en: ["Vitz KSP130 fuel economy", "Which Axio grades have push start?", "Compare Aqua and Prius"],
  si: ["vitz ekka fuel kiyada", "ඇක්සියෝ ටයර් සයිස් එක", "Premio stock eke thiyenawada"],
  ta: ["Aqua மைலேஜ் எவ்வளவு?", "Vitz டயர் அளவு", "Allion மற்றும் Premio ஒப்பிடு"],
};
