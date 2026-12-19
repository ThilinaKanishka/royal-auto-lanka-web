import { useTranslations } from "next-intl";
import { ShieldCheck } from "@/components/ui/icons";

/** "Royal Certified" badge: the vehicle has a complete inspection report. */
export default function CertifiedBadge({ size = "sm" }: { size?: "sm" | "lg" }) {
  const t = useTranslations("inspection");
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-gold bg-ink/70 font-semibold text-gold-light backdrop-blur ${
        size === "lg" ? "px-3.5 py-1.5 text-sm" : "px-3 py-1 text-xs"
      }`}
    >
      <ShieldCheck width={size === "lg" ? 18 : 14} height={size === "lg" ? 18 : 14} aria-hidden="true" />
      <span className="btn-label">{t("badge")}</span>
    </span>
  );
}
