"use client";

import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { askAssistant } from "@/app/actions/assistant";
import type { AssistantReply, ChatContext, ChatPick, Lang } from "@/lib/assistant/types";
import { Close, WhatsApp } from "@/components/ui/icons";
import { whatsappLink } from "@/config/site";
import { AnswerActions, AnswerCard, type Send } from "./AssistantCards";

type Message = { id: number; role: "user"; text: string } | { id: number; role: "bot"; reply: AssistantReply } | { id: number; role: "error" };
type Saved = { messages: Message[]; context: ChatContext | null };

const KEY = "ral-assistant";
const MAX_SAVED = 40;

function load(): Saved {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Saved;
      if (Array.isArray(s.messages)) return { messages: s.messages.slice(-MAX_SAVED), context: s.context ?? null };
    }
  } catch {
    // private mode or bad data: start fresh
  }
  return { messages: [], context: null };
}

/**
 * Vehicle Assistant: a floating chat button (above the WhatsApp button) and a
 * chat panel. Full screen on phones. The conversation is kept for this visit
 * (sessionStorage); follow-up questions remember the last model.
 */
export default function AssistantWidget() {
  const t = useTranslations("assistant");
  const locale = useLocale() as Lang;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [context, setContext] = useState<ChatContext | null>(null);
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const [ready, setReady] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  // Restore this visit's conversation after hydration
  useEffect(() => {
    const s = load();
    nextId.current = Math.max(0, ...s.messages.map((m) => m.id)) + 1;
    /* eslint-disable react-hooks/set-state-in-effect -- state comes from sessionStorage, read after hydration */
    setMessages(s.messages);
    setContext(s.context);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ messages: messages.slice(-MAX_SAVED), context } satisfies Saved));
    } catch {
      // storage full or blocked
    }
  }, [messages, context, ready]);

  // Focus the input on open, the button on close; Escape closes
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Keep the newest message in view
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, pending, open]);

  const send: Send = useCallback(
    (question, opts) => {
      const q = question.trim().slice(0, 300);
      if (!q || pending) return;
      const userMsg: Message = { id: nextId.current++, role: "user", text: opts?.label ?? q };
      setMessages((m) => [...m, userMsg]);
      setText("");
      const pick: ChatPick | null = opts?.pick ?? null;
      startTransition(async () => {
        let reply: Awaited<ReturnType<typeof askAssistant>>;
        try {
          reply = await askAssistant({ text: q, locale, context, pick });
        } catch {
          reply = { error: true };
        }
        if ("error" in reply) {
          setMessages((m) => [...m, { id: nextId.current++, role: "error" }]);
          return;
        }
        setMessages((m) => [...m, { id: nextId.current++, role: "bot", reply }]);
        // A general answer (stock, opening hours, location…) has no context: forget the last model
        setContext(reply.context ?? null);
      });
    },
    [context, locale, pending],
  );

  const reset = () => {
    setMessages([]);
    setContext(null);
    inputRef.current?.focus();
  };

  // Close on phones after following a link (the panel covers the page there)
  const onNavigate = () => {
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  };

  const chips = [t("chip1"), t("chip2"), t("chip3"), t("chip4")];
  const chip =
    "rounded-full border border-gold/35 px-3 py-1.5 text-left text-[0.8rem] text-cream transition-colors duration-300 hover:border-gold hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-gold-light";

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t("open")}
        title={t("open")}
        className={`fixed right-5 bottom-[5.25rem] z-40 grid h-12 w-12 place-items-center rounded-full border border-gold/50 bg-ink text-gold-light shadow-[0_12px_30px_-8px_rgba(0,0,0,0.7)] transition-transform duration-500 ease-lux hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light sm:right-[2.125rem] sm:bottom-[6.25rem] sm:h-13 sm:w-13 ${open ? "max-sm:hidden" : ""}`}
      >
        {open ? (
          <Close width={22} height={22} />
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12Z" />
            <path d="M8.5 11h.01M12 11h.01M15.5 11h.01" strokeWidth="2.4" />
          </svg>
        )}
      </button>

      <div
        id={panelId}
        role="dialog"
        aria-labelledby={titleId}
        hidden={!open}
        data-lenis-prevent
        className="fixed inset-0 z-50 flex flex-col bg-ink sm:inset-auto sm:right-8 sm:bottom-[10.25rem] sm:h-[min(640px,calc(100dvh-12rem))] sm:w-[400px] sm:overflow-hidden sm:rounded-3xl sm:border sm:border-gold/25 sm:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
      >
        <header className="flex items-center gap-3 border-b border-line bg-panel px-4 py-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 text-gold-light" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 16l1.5-5.2A2 2 0 0 1 8.4 9.3h7.2a2 2 0 0 1 1.9 1.5L19 16M4 16h16v3H4zM7 19v1.5M17 19v1.5" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[0.95rem] font-semibold text-cream">
              {t("title")}
            </h2>
            <p className="truncate text-[0.72rem] text-mist">{t("subtitle")}</p>
          </div>
          {messages.length > 0 && (
            <button type="button" onClick={reset} className="rounded-full px-2.5 py-1 text-[0.74rem] text-mist hover:text-gold-light focus-visible:outline-2 focus-visible:outline-gold-light">
              {t("reset")}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              buttonRef.current?.focus();
            }}
            aria-label={t("close")}
            className="grid h-9 w-9 place-items-center rounded-full text-mist hover:bg-panel-2 hover:text-cream focus-visible:outline-2 focus-visible:outline-gold-light"
          >
            <Close width={20} height={20} />
          </button>
        </header>

        <div ref={listRef} role="log" aria-live="polite" aria-relevant="additions" className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
          {/* Welcome */}
          <div className="space-y-3">
            <p className="max-w-[92%] rounded-2xl rounded-tl-sm bg-panel px-3.5 py-2.5 text-[0.88rem] leading-relaxed text-cream">{t("welcome")}</p>
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-1.5">
                {chips.map((c) => (
                  <button key={c} type="button" className={chip} onClick={() => send(c)}>
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gold px-3.5 py-2 text-[0.88rem] text-ink">
                  <span className="sr-only">{t("youSaid")}: </span>
                  {m.text}
                </p>
              </div>
            ) : m.role === "error" ? (
              <div key={m.id} className="space-y-2">
                <p className="text-[0.88rem] text-cream">{t("error")}</p>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" data-lead="assistant" className="btn btn-whatsapp min-h-0 px-4 py-2 text-[0.8rem]">
                  <WhatsApp width={15} height={15} /> {t("actionWhatsapp")}
                </a>
              </div>
            ) : (
              <div key={m.id} lang={m.reply.lang} className="space-y-2">
                <span className="sr-only">{t("assistantSaid")}:</span>
                {m.reply.cards.map((card, i) => (
                  <AnswerCard key={i} card={card} send={send} onNavigate={onNavigate} />
                ))}
                <AnswerActions actions={m.reply.actions} onNavigate={onNavigate} />
              </div>
            ),
          )}

          {pending && (
            <p className="flex items-center gap-2 text-[0.82rem] text-mist" role="status">
              <span className="inline-flex gap-1" aria-hidden>
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold motion-reduce:animate-none" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold [animation-delay:0.15s] motion-reduce:animate-none" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold [animation-delay:0.3s] motion-reduce:animate-none" />
              </span>
              {t("thinking")}
            </p>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
          className="flex items-center gap-2 border-t border-line bg-panel px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <label htmlFor={`${panelId}-q`} className="sr-only">
            {t("inputLabel")}
          </label>
          <input
            ref={inputRef}
            id={`${panelId}-q`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
            placeholder={t("placeholder")}
            className="min-h-11 flex-1 rounded-full border border-line bg-ink px-4 text-[0.9rem] text-cream placeholder:text-mist/70 focus:border-gold/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={pending || !text.trim()}
            aria-label={t("send")}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold text-ink transition-colors hover:bg-gold-light disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </form>
      </div>
    </>
  );
}
