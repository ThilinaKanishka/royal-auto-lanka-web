import type { RequestStatus, RequestType } from "@/lib/requests";

export const STATUS_STYLE: Record<RequestStatus, string> = {
  new: "bg-gold text-ink",
  contacted: "bg-sky-500/20 text-sky-100",
  in_progress: "bg-amber-500/20 text-amber-100",
  done: "bg-emerald-500/20 text-emerald-100",
  rejected: "bg-cream/10 text-cream/60",
};

export const TYPE_STYLE: Record<RequestType, string> = {
  find_vehicle: "border-sky-400/40 text-sky-200",
  sell_vehicle: "border-emerald-400/40 text-emerald-200",
  auction_translation: "border-violet-400/40 text-violet-200",
  test_drive: "border-gold/50 text-gold-light",
};
