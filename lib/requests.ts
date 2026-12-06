// Client-safe types for customer requests (forms) and test drive bookings.

export const REQUEST_TYPES = ["find_vehicle", "sell_vehicle", "auction_translation", "test_drive"] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];

export const REQUEST_STATUSES = ["new", "contacted", "in_progress", "done", "rejected"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const BOOKING_STATUSES = ["pending", "confirmed", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const VEHICLE_CONDITIONS = ["excellent", "good", "fair", "needsWork"] as const;
export type VehicleCondition = (typeof VEHICLE_CONDITIONS)[number];

/** Most photos a visitor can send with one form. */
export const MAX_PHOTOS = { sell_vehicle: 8, auction_translation: 4 } as const;

/**
 * Error codes a public form can return. The page shows them in the visitor's
 * language (messages: forms.errors.*).
 */
export type FormErrorCode =
  | "required"
  | "tooLong"
  | "phone"
  | "email"
  | "number"
  | "year"
  | "yearRange"
  | "budgetRange"
  | "photosRequired"
  | "photosTooMany"
  | "photoInvalid"
  | "date"
  | "slot";

export type PublicFormState = {
  ok?: boolean;
  errors?: Record<string, FormErrorCode>;
  /** A problem with the whole form */
  error?: "captcha" | "server" | "tooMany" | "slotTaken" | "unavailable";
  /** Test drives: the secret for the status page */
  token?: string;
};

/** Sri Lankan and international numbers: 9–15 digits, spaces and dashes allowed. */
export function isValidPhone(value: string) {
  const v = value.trim();
  if (!/^\+?[0-9 ()-]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "").length;
  return digits >= 9 && digits <= 15;
}

export function isValidEmail(value: string) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim()) && value.length <= 200;
}

/** "0771234567" → "94771234567" for wa.me links; leaves international numbers as they are. */
export function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) return `94${digits.slice(1)}`;
  if (digits.length === 9 && digits.startsWith("7")) return `94${digits}`;
  return digits;
}
