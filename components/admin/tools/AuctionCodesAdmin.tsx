"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteAuctionCode, reorderAuctionCodes, saveAuctionCode } from "@/app/admin/actions/calculators";
import { AUCTION_CODE_KINDS, type AuctionCode, type AuctionCodeKind } from "@/lib/calculators";
import type { Localized } from "@/lib/i18n-content";
import LangTabs, { type LangCode } from "../LangTabs";
import { Notice, Section } from "../ui";
import { IconArrowDown, IconArrowUp, IconEdit, IconPlus, IconTrash } from "../icons";

const TITLES: Record<AuctionCodeKind, { title: string; description: string }> = {
  damage: { title: "Damage codes", description: "Letters and numbers drawn on the car diagram (A1, U2, W1, XX …)." },
  grade: { title: "Auction grades", description: "The overall grade of the vehicle (S, 6, 5, 4.5 … R, RA)." },
  interior: { title: "Interior grades", description: "Letter grades for the inside of the car (A to E)." },
};

export default function AuctionCodesAdmin({ codes }: { codes: AuctionCode[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, done?: () => void) => {
    setMsg(null);
    start(async () => {
      const res = await fn();
      if (res.message || !res.ok) setMsg({ ok: res.ok, text: res.message ?? "Could not save" });
      if (res.ok) {
        done?.();
        router.refresh();
      }
    });
  };

  return (
    <div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      {AUCTION_CODE_KINDS.map((kind) => {
        const list = codes.filter((c) => c.kind === kind);
        const move = (i: number, d: -1 | 1) => {
          const ids = list.map((c) => c.id);
          const j = i + d;
          if (j < 0 || j >= ids.length) return;
          [ids[i], ids[j]] = [ids[j], ids[i]];
          run(() => reorderAuctionCodes(ids));
        };
        return (
          <Section
            key={kind}
            title={TITLES[kind].title}
            description={TITLES[kind].description}
            action={
              <button type="button" onClick={() => setEditing(`new:${kind}`)} className="btn btn-ghost min-h-10 px-4">
                <IconPlus /> <span className="btn-label">Add</span>
              </button>
            }
          >
            {editing === `new:${kind}` && (
              <CodeForm pending={pending} onCancel={() => setEditing(null)} onSave={(code, meaning) => run(() => saveAuctionCode(null, { kind, code, meaning }), () => setEditing(null))} />
            )}
            <ul className="divide-y divide-line rounded-xl border border-line">
              {list.map((c, i) =>
                editing === c.id ? (
                  <li key={c.id} className="p-2">
                    <CodeForm
                      initial={c}
                      pending={pending}
                      onCancel={() => setEditing(null)}
                      onSave={(code, meaning) => run(() => saveAuctionCode(c.id, { kind, code, meaning }), () => setEditing(null))}
                    />
                  </li>
                ) : (
                  <li key={c.id} className="flex items-center gap-3 px-3 py-2">
                    <span className="w-12 shrink-0 font-mono text-gold-light">{c.code}</span>
                    <span className="min-w-0 flex-1 text-sm">
                      {c.meaning.en}
                      {(!c.meaning.si || !c.meaning.ta) && <span className="ml-2 text-xs text-mist">({[!c.meaning.si && "no Sinhala", !c.meaning.ta && "no Tamil"].filter(Boolean).join(", ")})</span>}
                    </span>
                    <button type="button" aria-label="Move up" disabled={pending || i === 0} onClick={() => move(i, -1)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream/10 disabled:opacity-30">
                      <IconArrowUp width={15} height={15} />
                    </button>
                    <button type="button" aria-label="Move down" disabled={pending || i === list.length - 1} onClick={() => move(i, 1)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream/10 disabled:opacity-30">
                      <IconArrowDown width={15} height={15} />
                    </button>
                    <button type="button" aria-label={`Edit ${c.code}`} onClick={() => setEditing(c.id)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream/10">
                      <IconEdit width={15} height={15} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${c.code}`}
                      disabled={pending}
                      onClick={() => confirm(`Delete ${c.code}?`) && run(() => deleteAuctionCode(c.id))}
                      className="grid h-8 w-8 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10"
                    >
                      <IconTrash width={14} height={14} />
                    </button>
                  </li>
                ),
              )}
              {list.length === 0 && <li className="p-4 text-sm text-mist">Nothing yet.</li>}
            </ul>
          </Section>
        );
      })}
    </div>
  );
}

function CodeForm({ initial, pending, onSave, onCancel }: { initial?: AuctionCode; pending: boolean; onSave: (code: string, meaning: { en: string; si: string; ta: string }) => void; onCancel: () => void }) {
  const [lang, setLang] = useState<LangCode>("en");
  const [code, setCode] = useState(initial?.code ?? "");
  const [meaning, setMeaning] = useState<Localized>(initial?.meaning ?? { en: "", si: "", ta: "" });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(code, { en: meaning.en, si: meaning.si ?? "", ta: meaning.ta ?? "" });
      }}
      className="mb-3 rounded-xl border border-gold/40 bg-panel/70 p-3"
    >
      <div className="grid gap-3 sm:grid-cols-[6rem_1fr]">
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Code *</span>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoFocus className="field font-mono" />
        </label>
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-xs text-mist">Meaning *</span>
            <LangTabs label="Meaning" value={lang} onChange={setLang} filled={{ en: !!meaning.en, si: !!meaning.si, ta: !!meaning.ta }} />
          </div>
          <input lang={lang} value={meaning[lang] ?? ""} onChange={(e) => setMeaning({ ...meaning, [lang]: e.target.value })} placeholder={lang === "en" ? "e.g. Small scratch" : meaning.en ? `= ${meaning.en}` : ""} className="field" />
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={pending} className="btn btn-gold min-h-10 px-6 disabled:opacity-60">
          <span className="btn-label">{pending ? "Saving…" : "Save"}</span>
        </button>
        <button type="button" onClick={onCancel} className="btn btn-ghost min-h-10 px-5">
          <span className="btn-label">Cancel</span>
        </button>
      </div>
    </form>
  );
}
