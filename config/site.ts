/**
 * ============================================================================
 *  ROYAL AUTO LANKA — BUSINESS DETAILS
 * ============================================================================
 *  Everything about the business lives here. Replace the PLACEHOLDER values
 *  with your real details — the whole site updates automatically.
 *
 *  Text that appears in all three languages has an `en`, `si` and `ta` field.
 * ============================================================================
 */

export const siteConfig = {
  name: "Royal Auto Lanka",

  /** Your live website address (no trailing slash). Used for SEO, sitemap and share links.
   *  You can also set NEXT_PUBLIC_SITE_URL in Vercel instead of editing this. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://royalautolanka.lk").replace(/\/$/, ""), // PLACEHOLDER

  /** Phone number as it should be DISPLAYED on the site. */
  phoneDisplay: "+94 77 123 4567", // PLACEHOLDER
  /** Phone number used for the "Call Now" button (international format, no spaces). */
  phoneLink: "+94771234567", // PLACEHOLDER

  /** WhatsApp number: country code + number, digits only, no "+" or leading 0.
   *  Example for 077 123 4567  ->  "94771234567" */
  whatsapp: "94771234567", // PLACEHOLDER

  address: {
    en: "No. 123, Main Street, Colombo 05, Sri Lanka", // PLACEHOLDER
    si: "අංක 123, ප්‍රධාන වීදිය, කොළඹ 05, ශ්‍රී ලංකාව", // PLACEHOLDER
    ta: "இல. 123, பிரதான வீதி, கொழும்பு 05, இலங்கை", // PLACEHOLDER
  },

  /** Link that opens your location in Google Maps (Share -> Copy link). */
  mapLink: "https://maps.google.com/?q=Colombo+05+Sri+Lanka", // PLACEHOLDER

  /** Google Maps embed URL. In Google Maps: Share -> Embed a map -> copy ONLY the
   *  src="..." value. The default below works without an API key. */
  mapEmbedUrl: "https://www.google.com/maps?q=Colombo%2005%2C%20Sri%20Lanka&output=embed", // PLACEHOLDER

  facebook: "https://www.facebook.com/", // PLACEHOLDER

  openingHours: [
    {
      days: { en: "Monday – Saturday", si: "සඳුදා – සෙනසුරාදා", ta: "திங்கள் – சனி" },
      hours: { en: "8.30 AM – 6.00 PM", si: "පෙ.ව. 8.30 – ප.ව. 6.00", ta: "காலை 8.30 – மாலை 6.00" },
    },
    {
      days: { en: "Sunday & Poya days", si: "ඉරිදා සහ පෝය දින", ta: "ஞாயிறு மற்றும் போயா தினங்கள்" },
      hours: { en: "9.00 AM – 1.00 PM", si: "පෙ.ව. 9.00 – ප.ව. 1.00", ta: "காலை 9.00 – மதியம் 1.00" },
    },
  ], // PLACEHOLDER

  /** Numbers shown in the "Driven by trust" section (they count up on scroll). */
  stats: {
    vehiclesSold: 1200, // PLACEHOLDER
    yearsInBusiness: 12, // PLACEHOLDER
    happyCustomers: 1100, // PLACEHOLDER
  },

  /** Brands shown in the scrolling brand strip. */
  brands: ["Toyota", "Nissan", "Honda", "Suzuki", "BMW", "Mercedes-Benz"],
} as const;

export type SiteConfig = typeof siteConfig;

/** wa.me link with an optional pre-filled message. */
export function whatsappLink(message?: string) {
  const base = `https://wa.me/${siteConfig.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
