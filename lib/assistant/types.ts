/** Vehicle Assistant: the reply sent to the chat (client-safe types). */
import type { ChatContext, ChatPick } from "./parser";
import type { Lang } from "./text";

export type { ChatContext, ChatPick, Lang };

export type TickState = "yes" | "no" | "text" | "none";

export type Card =
  /** plain text (FAQ answers, greetings, "we don't have that yet") */
  | { type: "text"; text: string; tone?: "info" | "missing" }
  /** one value, or a small table by grade */
  | { type: "value"; title: string; value?: string; rows?: { label: string; value: string }[]; note?: string }
  /** "which grades have X": grades with a tick */
  | { type: "ticks"; title: string; rows: { label: string; state: TickState; text?: string }[]; note?: string }
  /** body colours of a grade */
  | { type: "colours"; title: string; colours: { name: string; code?: string; option?: boolean }[]; note?: string }
  /** short side-by-side */
  | { type: "compare"; title: string; columns: string[]; rows: { label: string; values: string[] }[]; link: string; linkLabel: string }
  /** our vehicles for sale */
  | { type: "stock"; title: string; vehicles: { href: string; title: string; price: string; image: string | null; mileage: string }[] }
  /** "Did you mean …?" */
  | { type: "options"; title: string; options: { label: string; text: string; pick?: ChatPick }[] }
  /** example questions as chips */
  | { type: "examples"; title: string; questions: string[] }
  /** buttons to a page (test drive, sell, map, call) */
  | { type: "links"; links: { label: string; href: string; external?: boolean }[] };

export type Actions = {
  compare: string;
  model?: string;
  stock: string;
  whatsapp: string;
};

export type ResultType =
  | "answer"
  | "missing"
  | "clarify"
  | "stock"
  | "nostock"
  | "compare"
  | "chassis"
  | "faq"
  | "nomatch"
  | "small_talk"
  | "error";

export type AssistantReply = {
  lang: Lang;
  cards: Card[];
  actions: Actions;
  /** remembered for follow-up questions */
  context: ChatContext | null;
  result: ResultType;
};

export type AskInput = {
  text: string;
  /** the site's current language */
  locale: Lang;
  context?: ChatContext | null;
  pick?: ChatPick | null;
};
