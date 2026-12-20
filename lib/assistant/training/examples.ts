/**
 * Vehicle Assistant: starting training examples for the intent classifier.
 *
 * The same examples are loaded into the `assistant_examples` table by the
 * migration (see scripts/assistant-examples-sql.ts). The live assistant trains
 * from that table, so examples the admin adds (Admin → Assistant → "Correct
 * this" / "Mark as correct") are learned too. This file is the fallback when
 * the table cannot be read, and what the build checks the classifier with.
 *
 * lang: en, si (Sinhala letters), ta (Tamil letters), singlish (Sinhala or
 * Tamil in English letters). Vehicle names in a question are ignored when
 * learning the intent, so the model names here only make the examples realistic.
 */
import type { Intent } from "../synonyms";

export type ExampleLang = "en" | "si" | "ta" | "singlish";
export type ExampleMeta = { brand?: string; model?: string; generation?: string; grade?: string; feature?: string };
export type TrainingExample = ExampleMeta & { question: string; lang: ExampleLang; intent: Intent };

const list: TrainingExample[] = [];
function add(intent: Intent, lang: ExampleLang, questions: (string | [string, ExampleMeta])[]) {
  for (const q of questions) {
    if (typeof q === "string") list.push({ question: q, lang, intent });
    else list.push({ question: q[0], lang, intent, ...q[1] });
  }
}

const vitz = { brand: "Toyota", model: "toyota-vitz" };
const aqua = { brand: "Toyota", model: "toyota-aqua" };
const axio = { brand: "Toyota", model: "toyota-corolla-axio" };
const premio = { brand: "Toyota", model: "toyota-premio" };
const allion = { brand: "Toyota", model: "toyota-allion" };
const prius = { brand: "Toyota", model: "toyota-prius" };
const fielder = { brand: "Toyota", model: "toyota-corolla-fielder" };
const prado = { brand: "Toyota", model: "toyota-land-cruiser-prado" };
const hiace = { brand: "Toyota", model: "toyota-hiace" };
const sunny = { brand: "Nissan", model: "nissan-sunny" };
const leaf = { brand: "Nissan", model: "nissan-leaf" };

// --- Fuel economy -----------------------------------------------------------
add("fuel_economy", "en", [
  ["Toyota Vitz KSP130 1.0 F fuel economy", { ...vitz, generation: "XP130", grade: "1.0 F" }],
  ["what is the mileage of aqua", aqua],
  ["how many km per liter does the axio give", axio],
  ["fuel efficiency of premio", premio],
  ["kmpl of fielder hybrid", fielder],
  ["is the prius good on fuel", prius],
  ["vits fuel", vitz],
  ["fielder milage", fielder],
  ["fuel consumtion", {}],
  ["how economical is it", {}],
]);
add("fuel_economy", "singlish", [
  ["vitz ekka fuel kiyada", vitz],
  ["aqua eke mileage eka kiyada", aqua],
  ["litareta kiyak yanawada", {}],
  ["axio eka thel kochchara yanawada", axio],
  ["premio eke fuel average eka", premio],
  ["machan fielder eka km kiyak yanawada litareta", fielder],
  ["eke fuel kiyada", {}],
  ["mileage eka hodada", {}],
  ["aqua evvalavu mileage", aqua],
]);
add("fuel_economy", "si", [
  ["ප්‍රියස් එකේ ඉන්ධන පිරිමැසුම", prius],
  ["ඇක්වා එකේ මයිලේජ් එක", aqua],
  ["ලීටරයට කිලෝමීටර් කීයද", {}],
  ["තෙල් කොච්චර යනවද", {}],
  ["ඉන්ධන කාර්යක්ෂමතාව", {}],
]);
add("fuel_economy", "ta", [
  ["Aqua மைலேஜ் எவ்வளவு?", aqua],
  ["அதன் மைலேஜ் எவ்வளவு", {}],
  ["லிட்டருக்கு எத்தனை கிலோமீட்டர்", {}],
  ["எரிபொருள் சிக்கனம்", {}],
]);

// --- Engine -----------------------------------------------------------------
add("engine", "en", [
  ["What is the engine cc of Sunny FB15?", { ...sunny, generation: "B15" }],
  ["engine size of allion", allion],
  ["which engine does the premio have", premio],
  ["axio engine capacity", axio],
  ["how many cc is the vitz", vitz],
  ["displacement of prado", prado],
  ["engin type", {}],
  ["what motor is in it", {}],
]);
add("engine", "singlish", [
  ["sunny ekka cc kiyada", sunny],
  ["premio eke engine eka mokakda", premio],
  ["eke cc eka kiyada", {}],
  ["engine eka kohomada", {}],
  ["machan vitz eke enjin eka", vitz],
]);
add("engine", "si", [
  ["ප්‍රීමියෝ 2018 එන්ජිම", { ...premio, generation: "T260" }],
  ["එකේ එන්ජිම", {}],
  ["එන්ජින් ධාරිතාව කීයද", {}],
  ["සීසී කීයද", {}],
]);
add("engine", "ta", [
  ["Axio 2014 எஞ்சின்", { ...axio, generation: "E160" }],
  ["எஞ்சின் சிசி எவ்வளவு", {}],
  ["இன்ஜின் திறன் என்ன", {}],
]);

// --- Power ------------------------------------------------------------------
add("power", "en", [
  ["c-hr power", { brand: "Toyota", model: "toyota-c-hr" }],
  ["horsepower of the prado", prado],
  ["how much torque does the hiace have", hiace],
  ["bhp of vitz", vitz],
  ["how fast is it", {}],
  ["power output kw", {}],
]);
add("power", "singlish", [
  ["eke power eka kiyada", {}],
  ["prado eke horse power kiyada", prado],
  ["torque eka kochcharada", {}],
]);
add("power", "si", [
  ["බලය කීයද", {}],
  ["අශ්වබලය කොච්චරද", {}],
]);
add("power", "ta", [
  ["குதிரைத்திறன் எவ்வளவு", {}],
  ["சக்தி என்ன", {}],
]);

// --- Transmission -----------------------------------------------------------
add("transmission", "en", [
  ["yaris cross transmission", { brand: "Toyota", model: "toyota-yaris-cross" }],
  ["vitz transmision", vitz],
  ["is it auto or manual", {}],
  ["does the axio have a cvt gearbox", axio],
  ["gear type of premio", premio],
  ["automatic gear?", {}],
]);
add("transmission", "singlish", [
  ["auto da manual da", {}],
  ["gear eka auto da", {}],
  ["eke gearbox eka mokakda", {}],
]);
add("transmission", "si", [
  ["ගියර් පද්ධතිය මොකක්ද", {}],
  ["ඔටෝ ද මැනුවල් ද", {}],
]);
add("transmission", "ta", [
  ["கியர் பாக்ஸ் என்ன", {}],
  ["ஆட்டோமேட்டிக்கா மேனுவலா", {}],
]);

// --- Drive (2WD / 4WD) ------------------------------------------------------
add("drive", "en", [
  ["land cruiser prado 2015 4wd", { ...prado, generation: "J150" }],
  ["is the raize all wheel drive", { brand: "Toyota", model: "toyota-raize" }],
  ["2wd or 4wd", {}],
  ["is it four wheel drive", {}],
  ["awd available?", {}],
]);
add("drive", "singlish", [
  ["raize 4wd da", { brand: "Toyota", model: "toyota-raize" }],
  ["eka 4x4 da", {}],
  ["four wheel da two wheel da", {}],
]);
add("drive", "si", [
  ["රෝද හතරම ධාවනය ද", {}],
  ["4WD තියෙනවද", {}],
]);
add("drive", "ta", [
  ["நான்கு சக்கர இயக்கமா", {}],
  ["4WD உள்ளதா", {}],
]);

// --- Tyres ------------------------------------------------------------------
add("tyres", "en", [
  ["Axio 2015 tyre size", { ...axio, generation: "E160" }],
  ["alion tyer size", allion],
  ["what is the wheel size", {}],
  ["rim size of vitz", vitz],
  ["which tires fit the premio", premio],
  ["tyre size pls", {}],
  ["what about the tyre size?", {}],
]);
add("tyres", "singlish", [
  ["tyre size eka kiyada", {}],
  ["eke rim size eka", {}],
  ["machan aqua eke tayar size eka", aqua],
]);
add("tyres", "si", [
  ["ඇක්සියෝ ටයර් සයිස් එක", axio],
  ["ටයර් සයිස් එක?", {}],
  ["රෝදයේ ප්‍රමාණය", {}],
]);
add("tyres", "ta", [
  ["Vitz டயர் அளவு", vitz],
  ["சக்கர அளவு என்ன", {}],
  ["டயர் சைஸ்", {}],
]);

// --- Dimensions -------------------------------------------------------------
add("dimensions", "en", [
  ["corolla axio dimensions", axio],
  ["how wide is the premio", premio],
  ["length of the hiace", hiace],
  ["height and width", {}],
  ["ground clearance of prado", prado],
  ["how big is it", {}],
]);
add("dimensions", "singlish", [
  ["eke dige kiyada", {}],
  ["pata kochcharada", {}],
  ["usa kiyada", {}],
]);
add("dimensions", "si", [
  ["දිග පළල උස", {}],
  ["වාහනයේ ප්‍රමාණය කීයද", {}],
]);
add("dimensions", "ta", [
  ["நீளம் அகலம் உயரம்", {}],
  ["அளவுகள் என்ன", {}],
]);

// --- Weight -----------------------------------------------------------------
add("weight", "en", [
  ["Prado weight", prado],
  ["how heavy is the vitz", vitz],
  ["kerb weight of fielder", fielder],
  ["curb weight", {}],
  ["what does it weigh", {}],
]);
add("weight", "singlish", [
  ["eke bara kiyada", {}],
  ["bara kochcharada", {}],
]);
add("weight", "si", [["බර කීයද", {}], ["වාහනයේ බර", {}]]);
add("weight", "ta", [["எடை எவ்வளவு", {}], ["வாகனத்தின் எடை", {}]]);

// --- Seats ------------------------------------------------------------------
add("seats", "en", [
  ["Corolla Fielder NZE161G seats", { ...fielder, generation: "E160" }],
  ["Allion A18 S Package 2012 seats", { ...allion, generation: "T260", grade: "A18 S Package" }],
  ["how many seats in the noah", { brand: "Toyota", model: "toyota-noah" }],
  ["seating capacity", {}],
  ["is it a 7 seater", {}],
  ["how many passengers", {}],
]);
add("seats", "singlish", [
  ["voxy seats kiyada", { brand: "Toyota", model: "toyota-voxy" }],
  ["eke seats kiyada", {}],
  ["kiyadenekta yanna puluwanda", {}],
  ["seat kiyak thiyenawada", {}],
]);
add("seats", "si", [["ආසන කීයද", {}], ["කී දෙනෙක්ට යන්න පුළුවන්ද", {}], ["සීට් කීයක් තියෙනවද", {}]]);
add("seats", "ta", [["இருக்கைகள் எத்தனை", {}], ["எத்தனை பேர் பயணிக்கலாம்", {}]]);

// --- Boot -------------------------------------------------------------------
add("boot", "en", [
  ["hiace kdh boot space", { ...hiace, generation: "H200" }],
  ["how big is the trunk", {}],
  ["luggage capacity of axio", axio],
  ["cargo space", {}],
  ["boot size in litres", {}],
]);
add("boot", "singlish", [
  ["boot eka loku da", {}],
  ["dicky eka kochcharada", {}],
  ["badu danna ida thiyenawada", {}],
]);
add("boot", "si", [["බූට් එකේ ඉඩ", {}], ["ඩිකී එක ලොකුද", {}]]);
add("boot", "ta", [["டிக்கி இடம் எவ்வளவு", {}], ["பூட் ஸ்பேஸ்", {}]]);

// --- Colours ----------------------------------------------------------------
add("colours", "en", [
  ["aqua colours", aqua],
  ["and the colours", {}],
  ["what colors are available", {}],
  ["does the vitz come in red", vitz],
  ["body colour options for premio", premio],
  ["colour codes", {}],
]);
add("colours", "singlish", [
  ["colors monawada thiyenne", {}],
  ["pata monawada", {}],
  ["kalu pata thiyenawada", {}],
]);
add("colours", "si", [["වර්ණ මොනවද", {}], ["පාට මොනවද තියෙන්නේ", {}]]);
add("colours", "ta", [["என்ன நிறங்கள் உள்ளன", {}], ["கலர்கள் என்ன", {}]]);

// --- Model code -------------------------------------------------------------
add("model_code", "en", [
  ["Vitz KSP90 model code", { ...vitz, generation: "XP90" }],
  ["what is the chassis code of axio", axio],
  ["model code of premio 2016", { ...premio, generation: "T260" }],
  ["frame code", {}],
  ["katashiki", {}],
]);
add("model_code", "singlish", [["model code eka mokakda", {}], ["chassis code eka kiyanna", {}]]);
add("model_code", "si", [["මොඩල් කෝඩ් එක", {}]]);
add("model_code", "ta", [["மாடல் குறியீடு என்ன", {}]]);

// --- Feature ----------------------------------------------------------------
add("feature", "en", [
  ["Does the Premio have cruise control?", { ...premio, feature: "cruise_control" }],
  ["which axio grades have push start", { ...axio, feature: "push_start" }],
  ["Vitz XP130 airbags", { ...vitz, generation: "XP130", feature: "airbag_driver" }],
  ["axio reverse camara", { ...axio, feature: "rear_camera" }],
  ["does it have a sunroof", { feature: "sunroof" }],
  ["is there keyless entry", { feature: "smart_key" }],
]);
add("feature", "singlish", [
  ["vitz 2012 reverse camera thiyenawada", { ...vitz, generation: "XP130", feature: "rear_camera" }],
  ["push start thiyenawada", { feature: "push_start" }],
  ["airbag thiyenawada", { feature: "airbag_driver" }],
]);
add("feature", "si", [["විට්ස් KSP130 එකේ පුෂ් ස්ටාර්ට් තියෙනවද", { ...vitz, generation: "XP130", feature: "push_start" }]]);
add("feature", "ta", [["ரிவர்ஸ் கேமரா உள்ளதா", { feature: "rear_camera" }]]);

// --- Grades -----------------------------------------------------------------
add("grades", "en", [
  ["what grades does the vitz have", vitz],
  ["list of axio grades", axio],
  ["which trims are there", {}],
  ["all versions of premio", premio],
  ["grade list", {}],
]);
add("grades", "singlish", [["grades monawada", {}], ["mona mona grade da thiyenne", {}]]);
add("grades", "si", [["ග්‍රේඩ් මොනවද", {}], ["තියෙන ග්‍රේඩ් ලැයිස්තුව", {}]]);
add("grades", "ta", [["என்ன கிரேடுகள் உள்ளன", {}]]);

// --- Compare ----------------------------------------------------------------
add("compare", "en", [
  ["Toyota Aqua vs Toyota Prius vs Nissan Leaf", { ...aqua }],
  ["Sunny FB15 or Corolla NZE121", { ...sunny, generation: "B15" }],
  ["premeo vs alion", premio],
  ["difference between axio and fielder", axio],
  ["compare vitz and aqua", vitz],
  ["which is better", {}],
]);
add("compare", "singlish", [
  ["aqua da prius da hoda", aqua],
  ["mokada hoda", {}],
  ["wenasa mokakda", {}],
]);
add("compare", "si", [["ඇක්සියෝ සහ ප්‍රීමියෝ සසඳන්න", axio], ["මොකක්ද හොඳ", {}], ["වෙනස මොකක්ද", {}]]);
add("compare", "ta", [["Allion மற்றும் Premio ஒப்பிடு", allion], ["எது சிறந்தது", {}], ["வித்தியாசம் என்ன", {}]]);

// --- Price ------------------------------------------------------------------
add("price", "en", [
  ["nissan leaf price", leaf],
  ["camry prise", { brand: "Toyota", model: "toyota-camry" }],
  ["how much is a vitz", vitz],
  ["what does an aqua cost", aqua],
  ["market value of axio 2014", { ...axio, generation: "E160" }],
  ["price in sri lanka", {}],
  ["how much", {}],
  ["rate of premio", premio],
]);
add("price", "singlish", [
  ["axio 2010 gana kiyada", { ...axio, generation: "E140" }],
  ["machan axio 2010 gana kiyada", { ...axio, generation: "E140" }],
  ["eke milak kiyada", {}],
  ["ganan kiyada", {}],
  ["kiyada yanne", {}],
  ["vitz ekak kiyak wenawada", vitz],
]);
add("price", "si", [["ඇක්වා එකේ මිල කීයද", aqua], ["මිල කීයද", {}], ["ගණන කීයද", {}], ["එකේ මිල", {}]]);
add("price", "ta", [["யாரிஸ் விலை என்ன", { brand: "Toyota", model: "toyota-yaris" }], ["விலை எவ்வளவு", {}], ["என்ன விலை", {}]]);

// --- Chassis year -----------------------------------------------------------
add("chassis_year", "en", [
  ["manufacture year of NZE141-6012345", {}],
  ["what year is chassis KSP130-2012345", {}],
  ["check my chassis number NHP10-6123456", {}],
  ["year of make from frame number", {}],
]);
add("chassis_year", "singlish", [["chassis number eken awurudda balanna", {}], ["hadapu awurudda kiyada", {}]]);
add("chassis_year", "si", [["චැසි අංකයෙන් වර්ෂය", {}], ["නිෂ්පාදිත වර්ෂය", {}]]);
add("chassis_year", "ta", [["சேஸ் எண் ஆண்டு", {}], ["தயாரிப்பு ஆண்டு", {}]]);

// --- Stock (a named model) --------------------------------------------------
add("stock", "en", [
  ["Do you have a Premio in stock?", premio],
  ["is there an aqua available", aqua],
  ["any vitz for sale", vitz],
  ["got a prado?", prado],
  ["is the axio available now", axio],
]);
add("stock", "singlish", [
  ["Premio stock eke thiyenawada", premio],
  ["aqua ekak thiyenawada", aqua],
  ["vitz ekak ganna puluwanda", vitz],
  ["axio ekak gawa thiyenawada", axio],
]);
add("stock", "si", [["ප්‍රියස් එකක් තියෙනවද", prius], ["ඇක්වා ස්ටොක් එකේ තියෙනවද", aqua]]);
add("stock", "ta", [["அக்வா கையிருப்பில் உள்ளதா", aqua], ["விட்ஸ் இருக்கா", vitz]]);

// --- Inventory (what vehicles do you have) ----------------------------------
add("inventory", "en", [
  ["what vehicles do you have", {}],
  ["available cars", {}],
  ["What cars do you have for sale?", {}],
  ["show me your stock", {}],
  ["hybrid cars under 50 lakhs", {}],
  ["vans available", {}],
  ["cars after 2018 under 8 million", {}],
  ["what do you have in your yard", {}],
  ["show all vehicles", {}],
  ["what vehicles are for sale", {}],
]);
add("inventory", "singlish", [
  ["monawada thiyena wahana", {}],
  ["monwda thiyna wahna", {}],
  ["oyala gawa mokada thiyenne", {}],
  ["oyala langa mokakda thiyenne bn", {}],
  ["stock eke thiyena wahana", {}],
  ["machan vahana monawada thiyenawada", {}],
  ["aiya ganna puluwan wahana mokada", {}],
  ["lakh 80 wage wahana thiyenawada", {}],
  ["toyota suv thiyenawada", { brand: "Toyota" }],
  ["diesel van thiyenawada", {}],
]);
add("inventory", "si", [
  ["විකුණන්න තියෙන වාහන", {}],
  ["ඔයාලා ළඟ තියෙන වාහන මොනවද", {}],
  ["ලක්ෂ 50ට අඩු හයිබ්‍රිඩ් වාහන", {}],
  ["ජීප් තියෙනවද", {}],
]);
add("inventory", "ta", [
  ["உங்களிடம் என்ன வாகனங்கள் உள்ளன", {}],
  ["விற்பனைக்கு உள்ள கார்கள்", {}],
  ["ஹைப்ரிட் வாகனங்கள் இருக்கா", {}],
  ["50 லட்சத்துக்குள் கார்கள் உள்ளனவா", {}],
]);

// --- Brand new / unregistered ----------------------------------------------
add("brand_new", "en", [
  ["do you have brand new cars", {}],
  ["unregistered vehicles", {}],
  ["any brand new suv", {}],
  ["zero mileage cars", {}],
  ["new cars for sale", {}],
]);
add("brand_new", "singlish", [
  ["unregistered vehicles thiyenawada", {}],
  ["machan monwda brand new oyala gawa gann thiyna wahna", {}],
  ["brand new toyota suv ekak ganna puluwanda", { brand: "Toyota" }],
  ["aluthma wahana thiyenawada", {}],
  ["register nokarapu wahana", {}],
]);
add("brand_new", "si", [["අලුත්ම වාහන තියෙනවද", {}], ["ලියාපදිංචි නොකළ වාහන", {}]]);
add("brand_new", "ta", [["புத்தம் புதிய கார்கள் உள்ளனவா", {}], ["பதிவு செய்யப்படாத வாகனங்கள்", {}]]);

// --- Overview ---------------------------------------------------------------
add("overview", "en", [
  ["tell me about the vitz", vitz],
  ["axio specs", axio],
  ["premio specifications", premio],
  ["details of the aqua", aqua],
  ["full specs", {}],
]);
add("overview", "singlish", [["vitz gana kiyanna", vitz], ["aqua eka gena wisthara", aqua]]);
add("overview", "si", [["ඇක්වා ගැන විස්තර", aqua], ["විස්තර කියන්න", {}]]);
add("overview", "ta", [["விவரங்கள் சொல்லுங்கள்", {}], ["அக்வா பற்றி", aqua]]);

// --- Opening hours ----------------------------------------------------------
add("faq_hours", "en", [
  ["what are your opening hours", {}],
  ["when are you open", {}],
  ["are you open on sunday", {}],
  ["closing time", {}],
  ["what time do you open tomorrow", {}],
  ["business hours", {}],
  ["opening times", {}],
  ["are you open now", {}],
  ["working hours", {}],
]);
add("faq_hours", "singlish", [
  ["aiya kochchara welawata arinne", {}],
  ["kiyatada arinne", {}],
  ["kiyatada wahanne", {}],
  ["irida open da", {}],
  ["poya dawase open da", {}],
  ["dan open da", {}],
  ["eppadi time open", {}],
]);
add("faq_hours", "si", [
  ["ඔබ විවෘත වේලාව කීයටද", {}],
  ["කීයටද අරින්නේ", {}],
  ["කීයටද වහන්නේ", {}],
  ["ඉරිදා විවෘතද", {}],
]);
add("faq_hours", "ta", [
  ["திறக்கும் நேரம் என்ன", {}],
  ["எப்போது திறந்திருக்கும்", {}],
  ["ஞாயிற்றுக்கிழமை திறந்திருக்குமா", {}],
  ["மூடும் நேரம்", {}],
  ["எத்தனை மணிக்கு திறக்கும்", {}],
  ["கடை எப்போது மூடும்", {}],
]);

// --- Location ---------------------------------------------------------------
add("faq_location", "en", [
  ["where is your showroom", {}],
  ["what is your address", {}],
  ["where are you", {}],
  ["location please", {}],
  ["directions to your shop", {}],
  ["google map link", {}],
  ["which city are you in", {}],
  ["how to find you", {}],
  ["how can i reach your place", {}],
  ["route to the showroom", {}],
  ["where is your yard", {}],
]);
add("faq_location", "singlish", [
  ["showroom eka koheda", {}],
  ["oyala inne koheda", {}],
  ["address eka denna", {}],
  ["yard eka thiyenne koheda", {}],
  ["location eka evanna", {}],
  ["kohomada enne", {}],
  ["enga irukkinga", {}],
]);
add("faq_location", "si", [["ලිපිනය මොකක්ද", {}], ["ඔයාලා ඉන්නේ කොහෙද", {}], ["ෂෝරූම් එක කොහෙද", {}]]);
add("faq_location", "ta", [["உங்கள் முகவரி என்ன", {}], ["ஷோரூம் எங்கே உள்ளது", {}], ["எங்கே இருக்கிறீர்கள்", {}]]);

// --- Phone ------------------------------------------------------------------
add("faq_phone", "en", [
  ["phone number", {}],
  ["how can I contact you", {}],
  ["whatsapp number", {}],
  ["give me your number", {}],
  ["mobile number please", {}],
  ["hotline", {}],
  ["can I speak to someone", {}],
]);
add("faq_phone", "singlish", [
  ["phone number eka", {}],
  ["number eka denna", {}],
  ["call karanna puluwan number eka", {}],
  ["whatsapp number eka kiyanna", {}],
  ["katha karanna puluwanda", {}],
]);
add("faq_phone", "si", [["දුරකථන අංකය", {}], ["ෆෝන් නම්බර් එක", {}], ["කතා කරන්න අංකය", {}]]);
add("faq_phone", "ta", [["தொலைபேசி எண்", {}], ["போன் நம்பர் என்ன", {}], ["உங்களை எப்படி தொடர்பு கொள்வது", {}]]);

// --- Test drive -------------------------------------------------------------
add("faq_test_drive", "en", [
  ["can I book a test drive", {}],
  ["test drive please", {}],
  ["can I try the car first", {}],
  ["i want to drive it before i buy", {}],
  ["book a test run", {}],
  ["test drive available?", {}],
]);
add("faq_test_drive", "singlish", [
  ["test drive ekak denna puluwanda", {}],
  ["drive karala balanna puluwanda", {}],
  ["test drive book karanna ona", {}],
  ["eliyata aran balanna puluwanda", {}],
]);
add("faq_test_drive", "si", [["ටෙස්ට් ඩ්‍රයිව්", {}], ["පදවා බලන්න පුළුවන්ද", {}]]);
add("faq_test_drive", "ta", [["டெஸ்ட் டிரைவ் கிடைக்குமா", {}], ["ஓட்டிப் பார்க்கலாமா", {}]]);

// --- Sell my car ------------------------------------------------------------
add("faq_sell", "en", [
  ["I want to sell my car", {}],
  ["do you buy used cars", {}],
  ["sell my vehicle", {}],
  ["can you buy my car", {}],
  ["trade in my old car", {}],
  ["what will you pay for my car", {}],
  ["exchange my vehicle", {}],
  ["do you buy old vehicles", {}],
  ["will you take my car", {}],
]);
add("faq_sell", "singlish", [
  ["mage wahanaya wikunanna puluwanda", {}],
  ["car eka wikunanna ona", {}],
  ["mage vitz eka denna ona", vitz],
  ["oyala wahana ganne da", {}],
  ["exchange karanna puluwanda", {}],
]);
add("faq_sell", "si", [["මගේ කාර් එක විකුණන්න", {}], ["වාහනයක් විකුණන්න පුළුවන්ද", {}], ["ඔයාලා වාහන ගන්නවද", {}]]);
add("faq_sell", "ta", [["என் வாகனத்தை விற்க வேண்டும்", {}], ["பழைய காரை வாங்குவீர்களா", {}]]);

// --- Greeting ---------------------------------------------------------------
add("greeting", "en", [["hi", {}], ["hello there", {}], ["hey", {}], ["good evening", {}], ["good afternoon", {}], ["hi there bro", {}]]);
add("greeting", "singlish", [["ayubowan machan", {}], ["kohomada", {}], ["hi machan", {}], ["hello aiya", {}], ["vanakkam", {}]]);
add("greeting", "si", [["ආයුබෝවන් ඔබට", {}], ["හෙලෝ", {}], ["කොහොමද", {}]]);
add("greeting", "ta", [["வணக்கம் சார்", {}], ["ஹலோ", {}]]);

// --- Thanks -----------------------------------------------------------------
add("thanks", "en", [["thanks bro", {}], ["thank you", {}], ["thx", {}], ["great thanks", {}], ["ok thanks", {}], ["appreciate it", {}], ["cheers", {}]]);
add("thanks", "singlish", [["isthuthi", {}], ["sthuthi", {}], ["thanks machan", {}], ["ela thanks aiya", {}], ["nandri", {}]]);
add("thanks", "si", [["ගොඩක් ස්තූතියි", {}], ["බොහොම ස්තූතියි", {}]]);
add("thanks", "ta", [["ரொம்ப நன்றி", {}], ["மிக்க நன்றி", {}]]);

export const SEED_EXAMPLES: readonly TrainingExample[] = list;
