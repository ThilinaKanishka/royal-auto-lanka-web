"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Facebook, LinkIcon, WhatsApp } from "@/components/ui/icons";

export default function ShareButtons({ url, title }: { url: string; title: string }) {
  const t = useTranslations("articles");
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // older browsers: select from a temporary field
      const input = document.createElement("input");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const btn = "grid h-11 w-11 place-items-center rounded-full border border-line text-cream/80 transition-colors duration-500 hover:border-gold hover:text-gold";

  return (
    <div className="flex items-center gap-3">
      <span className="eyebrow">{t("share")}</span>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label={t("shareWhatsApp")} title={t("shareWhatsApp")} className={btn}>
        <WhatsApp width={20} height={20} />
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("shareFacebook")}
        title={t("shareFacebook")}
        className={btn}
      >
        <Facebook />
      </a>
      <button type="button" onClick={copy} aria-label={t("copyLink")} title={t("copyLink")} className={btn}>
        {copied ? <Check className="text-emerald-300" /> : <LinkIcon />}
      </button>
      <span role="status" className={`text-xs text-emerald-300 transition-opacity ${copied ? "opacity-100" : "opacity-0"}`}>
        {t("copied")}
      </span>
    </div>
  );
}
