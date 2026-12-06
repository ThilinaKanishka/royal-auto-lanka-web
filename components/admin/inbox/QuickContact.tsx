import { whatsappNumber } from "@/lib/requests";
import { IconPhone, IconWhatsApp } from "../icons";

/** One-click call and WhatsApp buttons for a customer. */
export default function QuickContact({ phone, message, compact = false }: { phone: string; message?: string; compact?: boolean }) {
  const wa = `https://wa.me/${whatsappNumber(phone)}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
  const cls = compact ? "grid h-10 w-10 place-items-center rounded-full border border-line hover:border-gold" : "btn btn-ghost min-h-11 px-4";
  return (
    <>
      <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={cls} aria-label={compact ? `Call ${phone}` : undefined}>
        <IconPhone width={17} height={17} />
        {!compact && <span className="btn-label">Call</span>}
      </a>
      <a href={wa} target="_blank" rel="noopener noreferrer" className={`${cls} ${compact ? "text-[#25d366]" : ""}`} aria-label={compact ? `WhatsApp ${phone}` : undefined}>
        <IconWhatsApp width={17} height={17} />
        {!compact && <span className="btn-label">WhatsApp</span>}
      </a>
    </>
  );
}
