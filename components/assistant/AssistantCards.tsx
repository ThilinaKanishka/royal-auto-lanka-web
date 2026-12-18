"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Actions, Card, ChatPick } from "@/lib/assistant/types";
import { ArrowRight, Check, Cross, WhatsApp } from "@/components/ui/icons";

export type Send = (text: string, opts?: { pick?: ChatPick; label?: string }) => void;

const box = "rounded-2xl border border-line bg-panel-2/70 p-3.5";
const chip =
  "rounded-full border border-gold/35 px-3 py-1.5 text-left text-[0.8rem] text-cream transition-colors duration-300 hover:border-gold hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold-light";

/** Opens a link; closes the chat on phones so the page is visible. */
function CardLink({ href, external, className, children, onNavigate }: { href: string; external?: boolean; className: string; children: React.ReactNode; onNavigate?: () => void }) {
  if (external || href.startsWith("http") || href.startsWith("tel:"))
    return (
      <a href={href} target={href.startsWith("tel:") ? undefined : "_blank"} rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  return (
    <Link href={href} className={className} onClick={onNavigate}>
      {children}
    </Link>
  );
}

export function AnswerCard({ card, send, onNavigate }: { card: Card; send: Send; onNavigate?: () => void }) {
  const t = useTranslations("assistant");
  switch (card.type) {
    case "text":
      return (
        <p className={`whitespace-pre-line text-[0.9rem] leading-relaxed ${card.tone === "missing" ? "rounded-2xl border border-gold/30 bg-gold/5 p-3.5 text-cream" : card.tone === "info" ? "text-mist" : "text-cream"}`}>
          {card.text}
        </p>
      );

    case "value":
      return (
        <div className={box}>
          <p className="text-[0.78rem] font-medium text-mist">{card.title}</p>
          {card.value && <p className="mt-1 text-lg font-semibold text-gold-light">{card.value}</p>}
          {card.rows && (
            <table className="mt-2 w-full text-[0.82rem]">
              <tbody>
                {card.rows.map((r, i) => (
                  <tr key={i} className="border-t border-line first:border-t-0">
                    <th scope="row" className="py-1.5 pr-3 text-left align-top font-normal text-mist">
                      {r.label}
                    </th>
                    <td className="py-1.5 text-right align-top font-medium text-cream">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {card.note && <p className="mt-2 text-[0.75rem] text-mist">{card.note}</p>}
        </div>
      );

    case "ticks":
      return (
        <div className={box}>
          <p className="text-[0.78rem] font-medium text-mist">{card.title}</p>
          <ul className="mt-2 space-y-1">
            {card.rows.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-[0.84rem]">
                {r.state === "yes" ? (
                  <Check width={16} height={16} className="mt-0.5 shrink-0 text-gold-light" aria-label={t("yes")} />
                ) : r.state === "no" ? (
                  <Cross width={16} height={16} className="mt-0.5 shrink-0 text-mist/60" aria-label={t("no")} />
                ) : r.state === "text" ? (
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full border border-gold-light" aria-hidden />
                ) : (
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-mist/40" aria-hidden />
                )}
                <span className={r.state === "no" ? "text-mist" : "text-cream"}>
                  {r.label}
                  {r.text && <span className="text-mist"> · {r.text}</span>}
                  {r.state === "none" && !r.text && card.rows.some((x) => x.state !== "none") && <span className="text-mist"> · {t("notYet")}</span>}
                </span>
              </li>
            ))}
          </ul>
          {card.note && <p className="mt-2 text-[0.75rem] text-mist">{card.note}</p>}
        </div>
      );

    case "colours":
      return (
        <div className={box}>
          <p className="text-[0.78rem] font-medium text-mist">{card.title}</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {card.colours.map((c) => (
              <li key={c.name} className="rounded-full border border-line px-2.5 py-1 text-[0.78rem] text-cream">
                {c.name}
                {c.code && <span className="text-mist"> ({c.code})</span>}
                {c.option && <span className="text-gold-light"> · {t("option")}</span>}
              </li>
            ))}
          </ul>
          {card.note && <p className="mt-2 text-[0.75rem] text-mist">{card.note}</p>}
        </div>
      );

    case "compare":
      return (
        <div className={box}>
          <p className="text-[0.78rem] font-medium text-mist">{card.title}</p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[280px] text-[0.78rem]">
              <thead>
                <tr>
                  <td />
                  {card.columns.map((c) => (
                    <th key={c} scope="col" className="px-1.5 pb-1.5 text-left align-bottom font-semibold text-gold-light">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {card.rows.map((r) => (
                  <tr key={r.label} className="border-t border-line">
                    <th scope="row" className="py-1.5 pr-1.5 text-left align-top font-normal text-mist">
                      {r.label}
                    </th>
                    {r.values.map((v, i) => (
                      <td key={i} className="px-1.5 py-1.5 align-top text-cream">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <CardLink href={card.link} onNavigate={onNavigate} className="mt-3 inline-flex items-center gap-1.5 text-[0.82rem] font-semibold text-gold-light hover:text-gold">
            {card.linkLabel} <ArrowRight width={14} height={14} />
          </CardLink>
        </div>
      );

    case "stock":
      return (
        <div>
          <p className="mb-2 text-[0.78rem] font-medium text-mist">{card.title}</p>
          <ul className="grid grid-cols-2 gap-2">
            {card.vehicles.map((v) => (
              <li key={v.href}>
                <CardLink href={v.href} onNavigate={onNavigate} className="group block overflow-hidden rounded-xl border border-line bg-panel-2 hover:border-gold/50 focus-visible:outline-2 focus-visible:outline-gold-light">
                  <div className="relative aspect-[16/10] bg-ink">
                    {v.image ? (
                      <Image src={v.image} alt={v.title} fill sizes="180px" className="object-cover" />
                    ) : (
                      <span className="grid h-full place-items-center text-[0.7rem] text-mist">{t("noPhoto")}</span>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-2 text-[0.78rem] font-medium text-cream">{v.title}</p>
                    <p className="mt-0.5 text-[0.8rem] font-semibold text-gold-light">{v.price}</p>
                    <p className="text-[0.7rem] text-mist">{v.mileage}</p>
                  </div>
                </CardLink>
              </li>
            ))}
          </ul>
        </div>
      );

    case "options":
      return (
        <div>
          <p className="mb-2 text-[0.9rem] text-cream">{card.title}</p>
          <div className="flex flex-wrap gap-1.5">
            {card.options.map((o) => (
              <button key={o.label} type="button" className={chip} onClick={() => send(o.text, { pick: o.pick, label: o.label })}>
                {o.label}
              </button>
            ))}
          </div>
        </div>
      );

    case "examples":
      return (
        <div>
          <p className="mb-2 text-[0.78rem] text-mist">{card.title}</p>
          <div className="flex flex-wrap gap-1.5">
            {card.questions.map((q) => (
              <button key={q} type="button" className={chip} onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>
      );

    case "links":
      return (
        <div className="flex flex-wrap gap-2">
          {card.links.map((l) => (
            <CardLink key={l.href} href={l.href} external={l.external} onNavigate={onNavigate} className="btn btn-gold min-h-0 px-4 py-2 text-[0.8rem]">
              {l.label}
            </CardLink>
          ))}
        </div>
      );
  }
}

/** The buttons under every answer. */
export function AnswerActions({ actions, onNavigate }: { actions: Actions; onNavigate?: () => void }) {
  const t = useTranslations("assistant");
  const cls =
    "inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[0.74rem] text-mist transition-colors duration-300 hover:border-gold/60 hover:text-cream focus-visible:outline-2 focus-visible:outline-gold-light";
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      <CardLink href={actions.compare} onNavigate={onNavigate} className={cls}>
        {t("actionCompare")}
      </CardLink>
      {actions.model && (
        <CardLink href={actions.model} onNavigate={onNavigate} className={cls}>
          {t("actionModel")}
        </CardLink>
      )}
      <CardLink href={actions.stock} onNavigate={onNavigate} className={cls}>
        {t("actionStock")}
      </CardLink>
      <a href={actions.whatsapp} target="_blank" rel="noopener noreferrer" data-lead="assistant" className={`${cls} border-whatsapp/40 text-whatsapp hover:border-whatsapp hover:text-whatsapp`}>
        <WhatsApp width={13} height={13} /> {t("actionWhatsapp")}
      </a>
    </div>
  );
}
