/**
 * Research helper: the feature rows used in every spec file, with the
 * Carsensor equipment label each comes from. Keys and labels must stay the
 * same in every file (Vehicle Comparisons lines features up by key).
 * Order here is the order on the website within each section.
 */
export const OPTION = { en: "Option", si: "විකල්ප", ta: "விருப்பத்தேர்வு" };

export const FEATURES = {
  // Safety
  airbag_driver: { section: "safety", jp: "運転席", label: { en: "Driver airbag", si: "රියදුරු එයාර්බෑගය", ta: "ஓட்டுநர் ஏர்பேக்" } },
  airbag_passenger: { section: "safety", jp: "助手席", label: { en: "Front passenger airbag", si: "ඉදිරි මගී එයාර්බෑගය", ta: "முன் பயணி ஏர்பேக்" } },
  airbag_side: { section: "safety", jp: "サイド", label: { en: "Side airbags", si: "පැති එයාර්බෑග්", ta: "பக்க ஏர்பேக்குகள்" } },
  airbag_curtain: { section: "safety", jp: "カーテン", label: { en: "Curtain airbags", si: "තිර එයාර්බෑග් (Curtain)", ta: "திரை ஏர்பேக்குகள் (Curtain)" } },
  abs: { section: "safety", jp: "ABS", label: { en: "ABS", si: "ABS", ta: "ABS" } },
  brake_assist: { section: "safety", jp: "ブレーキアシスト", label: { en: "Brake assist", si: "තිරිංග සහාය (Brake assist)", ta: "பிரேக் உதவி (Brake assist)" } },
  stability_control: { section: "safety", jp: "横滑り防止装置", label: { en: "Stability control (VSC)", si: "ස්ථායිතා පාලනය (VSC)", ta: "நிலைத்தன்மைக் கட்டுப்பாடு (VSC)" } },
  traction_control: { section: "safety", jp: "トラクションコントロール", label: { en: "Traction control", si: "ට්‍රැක්ෂන් පාලනය", ta: "இழுவைக் கட்டுப்பாடு (Traction control)" } },
  isofix: { section: "safety", jp: "ISOFIX対応チャイルドシート固定バー", label: { en: "ISOFIX child seat mounts", si: "ISOFIX ළමා ආසන සවිකිරීම්", ta: "ISOFIX குழந்தை இருக்கை பொருத்தம்" } },
  collision_mitigation: { section: "safety", jp: "衝突軽減装置", label: { en: "Pre-collision braking", si: "ගැටුම් වැළැක්වීමේ තිරිංග", ta: "மோதல் தவிர்ப்பு பிரேக்" } },
  lane_assist: { section: "safety", jp: "レーンアシスト", label: { en: "Lane assist", si: "මංතීරු සහාය (Lane assist)", ta: "பாதை உதவி (Lane assist)" } },
  pedal_misapplication: { section: "safety", jp: "アクセル踏み間違い防止装置", label: { en: "Pedal misapplication prevention", si: "ඇක්සලරේටරය වැරදීමෙන් පෑගීම වැළැක්වීම", ta: "ஆக்சிலரேட்டர் தவறான அழுத்த தடுப்பு" } },
  auto_high_beam: { section: "safety", jp: "オートマチックハイビーム", label: { en: "Automatic high beam", si: "ස්වයංක්‍රීය හයි බීම්", ta: "தானியங்கி ஹை பீம்" } },
  blind_spot_monitor: { section: "safety", jp: "ブラインドスポットモニター", label: { en: "Blind spot monitor", si: "අන්ධ කලාප මොනිටරය", ta: "பார்வையற்ற பகுதி கண்காணிப்பு" } },
  downhill_assist: { section: "safety", jp: "ダウンヒルアシストコントロール", label: { en: "Downhill assist control", si: "බෑවුම් බැසීමේ සහාය (Downhill assist)", ta: "இறக்க உதவி கட்டுப்பாடு (Downhill assist)" } },
  // Comfort and interior
  keyless_entry: { section: "comfort", jp: "キーレスエントリー", label: { en: "Keyless entry", si: "යතුරු රහිත ඇතුළුවීම", ta: "சாவியில்லா நுழைவு" } },
  push_start: { section: "comfort", jp: "エンジンスタートボタン", label: { en: "Push-button start", si: "බොත්තමෙන් එන්ජිම පණගැන්වීම", ta: "பொத்தான் மூலம் இயக்கம்" } },
  power_windows: { section: "comfort", jp: "パワーウィンドウ", label: { en: "Power windows", si: "විදුලි කවුළු", ta: "மின் ஜன்னல்கள்" } },
  auto_air_conditioning: { section: "comfort", jp: "エアコン・クーラー", label: { en: "Automatic climate control", si: "ස්වයංක්‍රීය වායුසමීකරණය", ta: "தானியங்கி ஏர் கண்டிஷனிங்" } },
  cruise_control: { section: "comfort", jp: "クルーズコントロール", label: { en: "Cruise control", si: "ක්‍රූස් කන්ට්‍රෝල්", ta: "குரூஸ் கட்டுப்பாடு" } },
  adaptive_cruise: { section: "comfort", jp: "車間距離自動制御システム", label: { en: "Adaptive cruise control", si: "ඇඩැප්ටිව් ක්‍රූස් කන්ට්‍රෝල්", ta: "தகவமைப்பு குரூஸ் கட்டுப்பாடு" } },
  leather_seats: { section: "comfort", jp: "本革シート", label: { en: "Leather seats", si: "සම් ආසන", ta: "தோல் இருக்கைகள்" } },
  power_driver_seat: { section: "comfort", jp: "運転席パワーシート", label: { en: "Power driver's seat", si: "විදුලි රියදුරු ආසනය", ta: "மின் ஓட்டுநர் இருக்கை" } },
  front_seat_heaters: { section: "comfort", jp: "前席シートヒーター", label: { en: "Front seat heaters", si: "ඉදිරි ආසන උණුසුම් කිරීම", ta: "முன் இருக்கை ஹீட்டர்" } },
  third_row_seats: { section: "comfort", jp: "3列目シート", label: { en: "Third-row seats", si: "තුන්වන පේළියේ ආසන", ta: "மூன்றாம் வரிசை இருக்கைகள்" } },
  power_sliding_doors: { section: "comfort", jp: "電動スライドドア", label: { en: "Power sliding doors", si: "විදුලි ස්ලයිඩින් දොරවල්", ta: "மின் சறுக்கு கதவுகள்" } },
  rear_entertainment: { section: "comfort", jp: "リアエンターテイメントシステム", label: { en: "Rear-seat screen", si: "පසු ආසන තිරය", ta: "பின் இருக்கை திரை" } },
  // Exterior
  alloy_wheels: { section: "exterior", jp: "アルミホイール", label: { en: "Alloy wheels", si: "ඇලෝයි රෝද", ta: "அலாய் சக்கரங்கள்" } },
  hid_headlamps: { section: "exterior", jp: "ディスチャージドランプ", label: { en: "HID headlamps", si: "HID හෙඩ්ලයිට්", ta: "HID முகப்பு விளக்குகள்" } },
  front_fog_lamps: { section: "exterior", jp: "フロントフォグランプ", label: { en: "Front fog lamps", si: "ඉදිරි මීදුම් ලාම්පු", ta: "முன் பனி விளக்குகள்" } },
  privacy_glass: { section: "exterior", jp: "プライバシーガラス", label: { en: "Privacy glass", si: "අඳුරු වීදුරු (Privacy glass)", ta: "இருண்ட கண்ணாடி (Privacy glass)" } },
  sunroof: { section: "exterior", jp: "サンルーフ", label: { en: "Sunroof", si: "සන්රූෆ්", ta: "சன்ரூஃப்" } },
  rear_spoiler: { section: "exterior", jp: "リアスポイラー", label: { en: "Rear spoiler", si: "පසු ස්පොයිලරය", ta: "பின் ஸ்பாய்லர்" } },
  roof_rails: { section: "exterior", jp: "ルーフレール", label: { en: "Roof rails", si: "වහල රේල් (Roof rails)", ta: "கூரை தண்டவாளங்கள் (Roof rails)" } },
  power_back_door: { section: "exterior", jp: "電動バックドア", label: { en: "Power tailgate", si: "විදුලි පසු දොර", ta: "மின் பின் கதவு" } },
  // Technology
  navigation: { section: "technology", jp: "カーナビゲーション", label: { en: "Navigation (factory)", si: "නැවිගේෂන් (කර්මාන්තශාලා)", ta: "வழிசெலுத்தல் (தொழிற்சாலை)" } },
  rear_camera: { section: "technology", jp: "バックカメラ", label: { en: "Reversing camera", si: "පසුපස කැමරාව", ta: "பின்புற கேமரா" } },
  parking_sensors: { section: "technology", jp: "ソナー", label: { en: "Parking sensors", si: "පාකින් සංවේදක", ta: "பார்க்கிங் சென்சார்கள்" } },
  parking_assist: { section: "technology", jp: "インテリジェントパーキングアシスト", label: { en: "Intelligent parking assist", si: "ස්වයංක්‍රීය පාකින් සහාය", ta: "தானியங்கி பார்க்கிங் உதவி" } },
  idle_stop: { section: "technology", jp: "アイドリングストップシステム", label: { en: "Idle stop", si: "අයිඩ්ලින් නැවැත්වීම (Idle stop)", ta: "ஐடில் ஸ்டாப்" } },
  center_diff_lock: { section: "technology", jp: "センターデフロック", label: { en: "Centre differential lock", si: "මැද ඩිෆරන්ෂල් අගුල (Diff lock)", ta: "மைய டிஃபரென்ஷியல் பூட்டு (Diff lock)" } },
};
