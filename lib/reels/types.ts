/** Auto reels: shared types (used by the server page and the browser renderer). */

export const REEL_LANGS = ["en", "si", "ta"] as const;
export type ReelLang = (typeof REEL_LANGS)[number];
export const REEL_LANG_NAMES: Record<ReelLang, string> = { en: "English", si: "සිංහල (Sinhala)", ta: "தமிழ் (Tamil)" };

/** Everything written in the reel, already in one language. */
export type ReelText = {
  brandName: string;
  /** Intro line under the logo */
  tagline: string;
  /** "Toyota Aqua G" */
  title: string;
  /** "2018" */
  year: string;
  /** "Manufactured 2018 · Registered 2019" or "" */
  subtitle: string;
  /** Exactly the 3 key specs */
  specs: { label: string; value: string }[];
  priceLabel: string;
  price: string;
  negotiable: string | null;
  /** Badge text when the vehicle is Royal Certified */
  certified: string | null;
  /** Outro heading */
  outroHeading: string;
  callLabel: string;
  phone: string;
  whatsappLabel: string;
  whatsapp: string;
  website: string;
};

export const REEL_STYLES = [
  { id: "classic", name: "Royal gold", description: "Dark and elegant, gold lines, soft cross-fades" },
  { id: "modern", name: "Clean white", description: "White info card, bold type, sliding transitions" },
  { id: "vivid", name: "Bold colour", description: "Yellow price tag, punchy zooms with a flash" },
] as const;
export type ReelStyleId = (typeof REEL_STYLES)[number]["id"];
