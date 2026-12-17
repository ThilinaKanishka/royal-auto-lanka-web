/**
 * Research helper: English names for Toyota body colours as Carsensor lists
 * them in Japanese ("ホワイトパールクリスタルシャイン" → "White Pearl Crystal
 * Shine"). Toyota's colour names are English words written in katakana, so a
 * word dictionary covers them; a name it can't cover returns null and is
 * listed by enrich-carsensor.mjs, never guessed.
 */

// Carsensor shortens long names: "スパークリングブラックPクリスタルS"
const SHORT = [
  [/Pクリスタルシャイン|PクリスタルS|パールクリスタルS|PCシャイン|PCS(?![A-Z])/g, "パールクリスタルシャイン"],
  [/ガラスF(?![A-Z])|(?<=[ァ-ヿ])GF(?![A-Z])/g, "ガラスフレーク"],
  [/(?<=[ァ-ヿ])CS(?![A-Z])|クリスタルS(?![A-Z])/g, "クリスタルシャイン"],
  [/マイK/g, "マイカ"],
  [/アティチュードブラックM(?![A-Z.])/g, "アティチュードブラックマイカ"],
  [/ガラスフレークP(?![A-Z])/g, "ガラスフレークパール"],
  [/マイカM(?![A-Z])/g, "マイカメタリック"],
  [/P(?=マイカ)/g, "パール"],
  [/(?<=[ァ-ヿ])P(?![A-Z])/g, "パール"],
  [/(?<=[ァ-ヿ])M(?![A-Z.])/g, "メタリック"],
  [/(?<=[ァ-ヿ])x(?=[ァ-ヿ])/g, "×"],
  [/(?<=[ァ-ヿ])TM(?![A-Z])/g, "トーニングメタリック"],
];

export const COLOUR_WORDS = {
  // colours
  ホワイト: "White", ブラック: "Black", シルバー: "Silver", グレー: "Gray", グレイ: "Gray", レッド: "Red", ブルー: "Blue",
  グリーン: "Green", イエロー: "Yellow", オレンジ: "Orange", ブラウン: "Brown", ベージュ: "Beige", ゴールド: "Gold",
  ピンク: "Pink", パープル: "Purple", バイオレット: "Violet", ワイン: "Wine", ボルドー: "Bordeaux", マルーン: "Maroon",
  ネイビー: "Navy", ターコイズ: "Turquoise", アクア: "Aqua", シアン: "Cyan", ティール: "Teal", カーキ: "Khaki",
  ブロンズ: "Bronze", カッパー: "Copper", チタン: "Titanium", チタニウム: "Titanium", グラファイト: "Graphite",
  ガンメタリック: "Gunmetallic", ガンメタル: "Gunmetal", シャンパン: "Champagne", クリーム: "Cream", アイボリー: "Ivory",
  ライム: "Lime", オリーブ: "Olive", ミント: "Mint", ラベンダー: "Lavender", ローズ: "Rose", チェリー: "Cherry",
  ルビー: "Ruby", サファイア: "Sapphire", エメラルド: "Emerald", アメジスト: "Amethyst", ジェード: "Jade", ジェイド: "Jade",
  トパーズ: "Topaz", ガーネット: "Garnet", アンバー: "Amber", セピア: "Sepia", モカ: "Mocha", ココア: "Cocoa", キャメル: "Camel",
  サンド: "Sand", ストーン: "Stone", スレート: "Slate", スモーク: "Smoke", アッシュ: "Ash", アーバン: "Urban",
  スカイ: "Sky", オーシャン: "Ocean", マリン: "Marine", アイス: "Ice", スノー: "Snow", ミスト: "Mist", ミスティック: "Mystic",
  ムーン: "Moon", ムーンストーン: "Moonstone", サン: "Sun", サンセット: "Sunset", スター: "Star", コスモ: "Cosmo",
  // finishes
  パール: "Pearl", マイカ: "Mica", メタリック: "Metallic", クリスタル: "Crystal", シャイン: "Shine", ガラス: "Glass",
  フレーク: "Flake", トーニング: "Toning", ソリッド: "Solid", ツートーン: "Two-tone", ツートン: "Two-tone",
  // modifiers
  ライト: "Light", ダーク: "Dark", ディープ: "Deep", ペール: "Pale", ブライト: "Bright", ベリー: "Very", スーパー: "Super",
  ラグジュアリー: "Luxury", プラチナ: "Platinum", スパークリング: "Sparkling", スパークル: "Sparkle", アティチュード: "Attitude",
  ブラッキッシュ: "Blackish", ブルーイッシュ: "Bluish", グレイッシュ: "Grayish", グリーニッシュ: "Greenish",
  レディッシュ: "Reddish", イエローイッシュ: "Yellowish", ホワイティッシュ: "Whitish", パープリッシュ: "Purplish",
  ブラウニッシュ: "Brownish", ベージュイッシュ: "Beigish", アゲハ: "Ageha", スティール: "Steel", スチール: "Steel",
  ブロンド: "Blonde", ミディアム: "Medium", フレッシュ: "Fresh", クール: "Cool", ウォーム: "Warm", ソフト: "Soft",
  ビビッド: "Vivid", エレガント: "Elegant", ノーブル: "Noble", ロイヤル: "Royal", リッチ: "Rich", ラディアント: "Radiant",
  プレシャス: "Precious", セレスタイト: "Celestite", センシュアル: "Sensual", エモーショナル: "Emotional",
  ダイヤモンド: "Diamond", ジュエリー: "Jewelry", ジュエル: "Jewel", オーロラ: "Aurora", ストーム: "Storm",
  ファイア: "Fire", フレイム: "Flame", ブレイズ: "Blaze", ブラスト: "Blast", シャドー: "Shadow", ナイト: "Night",
  ミッドナイト: "Midnight", トワイライト: "Twilight", ハーバー: "Harbour", グレイスフル: "Graceful", ホワイトパール: "White Pearl",
  インディゴ: "Indigo", ウッド: "Wood", フォレスト: "Forest", リーフ: "Leaf", ムーディー: "Moody", ヘリテージ: "Heritage",
  ミネラル: "Mineral", メタル: "Metal", ストリーム: "Stream", ウルトラ: "Ultra", エキサイティング: "Exciting",
  ラピス: "Lapis", ラズリ: "Lazuli", ソニック: "Sonic", フロスティ: "Frosty", フロスト: "Frost", ネプチューン: "Neptune",
  アーバンカーキ: "Urban Khaki", ブリリアント: "Brilliant", ニュートラル: "Neutral", ボルドーマイカ: "Bordeaux Mica",
  アティテュード: "Attitude", カラー: "Colour", アース: "Earth", スポーティ: "Sporty", スポーツ: "Sport", ピュア: "Pure",
  クォーツ: "Quartz", クオーツ: "Quartz", オパール: "Opal", ブリーズ: "Breeze", ストロング: "Strong", ルージュ: "Rouge",
  ノワール: "Noir", ブラン: "Blanc", グリス: "Gris", ブルーメタリック: "Blue Metallic",
  アバンギャルド: "Avant-garde", グリニッシュ: "Greenish", フラクセン: "Flaxen", シェリー: "Sherry", バーニング: "Burning",
  レーザー: "Laser", コスミック: "Cosmic", クルーズ: "Cruise", ヴィンテージ: "Vintage", マゼンタ: "Magenta", マジェンタ: "Magenta",
  ファイアー: "Fire", イナズマ: "Inazuma", スパーキング: "Sparking", プラム: "Plum", マッシブ: "Massive", サーモテクト: "Thermotect",
  プレミアム: "Premium", グレージュ: "Greige", シルキー: "Silky", フロスティー: "Frosty", ミスティ: "Misty", ミスティー: "Misty",
  プラチナム: "Platinum", エアー: "Air", エア: "Air", シャドウ: "Shadow", サテン: "Satin", スカーレット: "Scarlet", ファイン: "Fine",
  ミステリアス: "Mysterious", コバルト: "Cobalt", ブログレス: "Progress", プログレス: "Progress", シトラス: "Citrus", ブルイッシュ: "Bluish",
  グリッター: "Glitter", スプレンダー: "Splendor", クリアー: "Clear", クリア: "Clear", シャイニング: "Shining", ロック: "Rock",
  パステル: "Pastel", プレステージャス: "Prestigious", マジェスティック: "Majestic", フタロシアニン: "Phthalocyanine",
  プレシャス: "Precious", ガラナ: "Garana", グレーイッシュ: "Grayish", モーブ: "Mauve", ハーバーサイド: "Harbourside",
  プレミア: "Premier", ジャスパー: "Jasper", グロウ: "Glow", マーべラス: "Marvelous", マーベラス: "Marvelous", スパイシー: "Spicy",
  スプラッシュ: "Splash", ウエーブ: "Wave", ウェーブ: "Wave", インペリアル: "Imperial", ジンジャー: "Ginger", メロー: "Mellow",
  インテリジェント: "Intelligent", トゥルー: "True", アージェンタム: "Argentum", ブラキッシュ: "Blackish", レジーナ: "Regina",
  ミレニアム: "Millennium", ネビュラ: "Nebula", コーラル: "Coral", アビス: "Abyss", ナイトシェード: "Nightshade", レオ: "Leo",
  マチュリティ: "Maturity", オリエント: "Orient", ロード: "Road", ウインド: "Wind", ウィンド: "Wind", フィールド: "Field",
  ランナー: "Runner", グレイシャス: "Gracious", コンフォート: "Comfort", ナチュラル: "Natural", ブラス: "Brass", マスタード: "Mustard",
  モス: "Moss", マジェスティ: "Majesty", メディアム: "Medium", エバー: "Ever", エバーグリーン: "Evergreen", セメント: "Cement",
  ブリティッシュ: "British", ソーダ: "Soda", カーム: "Calm", グレース: "Grace", カーディナル: "Cardinal", アルミナ: "Alumina",
  サイプレス: "Cypress", ライン: "Line", ラディアンス: "Radiance", スムース: "Smooth", バーリー: "Barley", オキサイド: "Oxide",
  アール: "Earl", ヴァーヂャー: "Verger", コズミック: "Cosmic", プラネット: "Planet", パーム: "Palm", ミズリナ: "Mizurina",
  アトランティック: "Atlantic", アズキ: "Azuki", グレーシャス: "Gracious", フレイバー: "Flavor", マット: "Matte",
  スペクトラ: "Spectra", ラスティ: "Rusty", エクセレント: "Excellent", アップル: "Apple", グロー: "Glow", エンシャント: "Ancient",
  オレンジッシュ: "Orangish", ギン: "Gin", グランド: "Grand", カントリー: "Country", シー: "Sea", ランド: "Land",
  ディーブ: "Deep", レイク: "Lake", クロム: "Chrome", マッド: "Mud", バス: "Bath", アクティブ: "Active", グレープ: "Grape",
  ドレッシー: "Dressy", ホワイティー: "Whitey", シェイプ: "Shape", スモーキー: "Smoky", マーベル: "Marvel", クリムゾン: "Crimson",
  スパーク: "Spark", トルマリン: "Tourmaline", フレイグランス: "Fragrance", メモリアル: "Memorial", スプリーム: "Supreme",
  アドベンチャー: "Adventure", クランべリー: "Cranberry", クランベリー: "Cranberry", シーダ: "Cedar", スペース: "Space",
  エターナル: "Eternal", モーニング: "Morning", マウンテン: "Mountain", ジェンティール: "Genteel", グリン: "Glin",
  オーセンティック: "Authentic", グレイス: "Grace", ハイランド: "Highland", スプル: "Spruce", アイスバーグ: "Iceberg",
  フェスタ: "Festa", オフ: "Off", ボイドー: "Bordeaux", アガット: "Agate", レイヤード: "Layered", プライム: "Prime", オーク: "Oak",
  ウェイ: "Way", スピリット: "Spirit", コン: "Kon", アオ: "Ao", キ: "Ki", アカ: "Aka", ブリック: "Brick", アウェイクン: "Awaken",
  ムース: "Mousse", アーミー: "Army", モモタロウ: "Momotaro", プレシャスレイ: "Precious Ray", ワイルド: "Wild",
  エバーレスト: "Everest", ミドリ: "Midori", シロ: "Shiro", ダイダイ: "Daidai", ベル: "Belle", バニラ: "Vanilla",
  ホワイティシュ: "Whitish", サルファ: "Sulfur",
  // two-tone joints: "ホワイト×ブラック"
  // Nissan
  ベルベット: "Velvet", スタイリッシュ: "Stylish", シャーベット: "Sherbet", スパー: "Super", オーガニック: "Organic", ハーベスト: "Harvest", メディタラニアン: "Mediterranean", カスタード: "Custard", コート: "Coat", ハーブ: "Herb", サクラ: "Sakura", フランボワーズ: "Framboise", ライラック: "Lilac", ルミナス: "Luminous", ビーンズ: "Beans", ショコラ: "Chocolat", シトロン: "Citron", キウイ: "Kiwi", マンゴー: "Mango", パプリカ: "Paprika", アイリッシュ: "Irish", パシフィック: "Pacific", チャイナ: "China", ダイアモンド: "Diamond", カモミール: "Chamomile", ビター: "Bitter", シャンパーニュ: "Champagne", ベール: "Veil", スプリング: "Spring", ナデシコ: "Nadeshiko", カプリ: "Capri", ホライズン: "Horizon", コロナ: "Corona", ニスモ: "NISMO", チャンピオン: "Champion", スカッシュ: "Squash", ウォーター: "Water", オアシス: "Oasis", ユーカリ: "Eucalyptus", ライトイニング: "Lightning", カベルネ: "Cabernet", マルチフレックス: "Multiflex", ギャラクシー: "Galaxy", キャニオン: "Canyon", ビートニック: "Beatnik", サーフ: "Surf", バーガンディ: "Burgundy", バーガンディー: "Burgundy", オペラ: "Opera", トーン: "Tone", スミレ: "Sumire", ステルス: "Stealth", サンライズ: "Sunrise", タンジェリン: "Tangerine", フレア: "Flare", スオミ: "Suomi", シャイニー: "Shiny", プリズム: "Prism", シェル: "Shell", レモン: "Lemon", ブロッサム: "Blossom", スターリング: "Sterling", アゼリア: "Azalea", フローズン: "Frozen", ソルベ: "Sorbet", セラドン: "Celadon", シナモン: "Cinnamon", ラテ: "Latte", カンジュク: "Kanjuku", カシス: "Cassis", ブルーム: "Bloom", ルナ: "Luna", カクタス: "Cactus",
  バブルガム: "Bubblegum", ジェット: "Jet", アスリート: "Athlete", ソード: "Sword", シリカ: "Silica", ブレス: "Breath", レイクショアー: "Lakeshore", キングフィッシャー: "Kingfisher", ラズベリー: "Raspberry", イエロイッシュ: "Yellowish", ハイライト: "Highlight",
  ジェントル: "Gentle", ドーバー: "Dover", チャコール: "Charcoal", ファウンテン: "Fountain", タイタン: "Titan", ウォーターフォール: "Waterfall",
  ガン: "Gun", ベイサイド: "Bayside", バイブラント: "Vibrant", レイクショア: "Lakeshore", ブレード: "Blade", メテオ: "Meteor", ワンガン: "Wangan", カーマイン: "Carmine", センシティブ: "Sensitive", モンテレー: "Monterey", パッショネイト: "Passionate", ブレーズ: "Blaze", アルティメイト: "Ultimate", イカヅチ: "Ikazuchi",
  "×": "×",
};

const dict = new Map(Object.entries(COLOUR_WORDS));
const RUN = /[ァ-ヿ・ー]+/g;

function segment(run) {
  const best = Array(run.length + 1).fill(null);
  best[0] = [];
  for (let i = 0; i < run.length; i++) {
    if (!best[i]) continue;
    if (run[i] === "・") {
      if (!best[i + 1] || best[i + 1].length > best[i].length) best[i + 1] = best[i];
      continue;
    }
    for (let j = i + 1; j <= run.length; j++) {
      const en = dict.get(run.slice(i, j));
      if (en === undefined) continue;
      const next = [...best[i], en];
      if (!best[j] || best[j].length > next.length) best[j] = next;
    }
  }
  return best[run.length]?.join(" ") ?? null;
}

/** Japanese colour name → English, or null when a word is not in the dictionary. */
const WHOLE = { 空色: "Sora-iro (Sky Blue)", 若草色: "Wakakusa-iro (Young Grass Green)" };

export function colourEn(ja) {
  if (WHOLE[ja]) return WHOLE[ja];
  // Crown colours start with a poetic Japanese word ("紅", "白夜"); the English name keeps the descriptive part
  let s = ja.normalize("NFKC").replace(/べ/g, "ベ").trim().replace(/^[一-鿿々]+[ぁ-ん]*(?=[ァ-ヿ])/, "");
  for (const [re, to] of SHORT) s = s.replace(re, to);
  let ok = true;
  s = s.replace(RUN, (run) => {
    const en = segment(run);
    if (en === null) ok = false;
    return ` ${en ?? run} `;
  });
  if (!ok || /[぀-ヿ一-鿿]/.test(s)) return null;
  return s
    .replace(/\s*×\s*/g, " × ")
    .replace(/\s*\/\s*/g, " / ")
    .replace(/\s+/g, " ")
    .replace(/\b(II|III|IV|V|VI)\b/g, "$1")
    .trim();
}
