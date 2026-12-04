import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type Props = {
  size?: "sm" | "lg";
  withWordmark?: boolean;
  className?: string;
};

/** Royal Auto Lanka crest (/public/logo.png) linking to the home page. */
export default function Logo({ size = "sm", withWordmark = false, className = "" }: Props) {
  const t = useTranslations("meta");
  const h = size === "lg" ? 120 : 52;
  return (
    <Link href="/" className={`group inline-flex items-center gap-3 ${className}`} aria-label={t("siteName")}>
      <Image
        src="/logo.png"
        alt={t("siteName")}
        width={Math.round(h * 0.77)}
        height={h}
        priority={size === "sm"}
        className="h-auto w-auto transition-transform duration-700 ease-lux group-hover:scale-[1.04]"
        style={{ height: h, width: "auto" }}
      />
      {withWordmark && (
        // Brand name is Latin in every language, so uppercase is safe here
        <span className="hidden max-w-[9rem] font-[family-name:var(--font-cinzel)] text-[0.8rem] leading-snug tracking-[0.22em] text-cream uppercase xl:block">
          {t("siteName")}
        </span>
      )}
    </Link>
  );
}
