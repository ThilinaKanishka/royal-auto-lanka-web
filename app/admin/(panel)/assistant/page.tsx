import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listFaqs, listQuestions, listSynonyms, synonymTargets, type QuestionFilter } from "@/lib/admin/assistant";
import { PageHeader, Section, EmptyState } from "@/components/admin/ui";
import { FaqAdmin, SynonymAdmin, DeleteOldQuestions } from "@/components/admin/assistant/AssistantAdmin";
import { TIME_ZONE } from "@/lib/format";

export const metadata: Metadata = { title: "Assistant" };

const RESULT_LABEL: Record<string, string> = {
  answer: "Answered",
  compare: "Compared",
  stock: "Showed stock",
  nostock: "Not in stock",
  chassis: "Chassis year",
  faq: "FAQ",
  small_talk: "Greeting",
  clarify: "Asked which one",
  missing: "No data yet",
  nomatch: "Not understood",
  error: "Error",
};
const LANG_LABEL: Record<string, string> = { en: "EN", si: "සිං", ta: "தமிழ்" };

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default async function AssistantAdminPage({ searchParams }: PageProps<"/admin/assistant">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter: QuestionFilter = sp.show === "unanswered" ? "unanswered" : "all";
  const q = typeof sp.q === "string" ? sp.q : "";
  const [questions, faqs, synonyms, targets] = await Promise.all([listQuestions(filter, q), listFaqs(), listSynonyms(), synonymTargets()]);
  const link = (show: QuestionFilter) => `/admin/assistant?${new URLSearchParams({ ...(show === "unanswered" ? { show } : {}), ...(q ? { q } : {}) })}`;
  const chip = (active: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-sm transition-colors ${active ? "border-gold bg-gold/15 text-gold-light" : "border-line text-mist hover:border-gold/50 hover:text-cream"}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Assistant">
        <a href="/en" target="_blank" className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Try it on the website</span>
        </a>
      </PageHeader>
      <p className="max-w-3xl text-sm text-mist">
        The <strong className="text-cream">Vehicle Assistant</strong> is the chat button on every public page. It answers from your own data only (vehicle specs, stock, chassis ranges and the FAQ below), with no AI service. Only the question text and the kind of answer are saved, never a name, phone number or IP address.
      </p>

      <Section title="Recent questions" description="Highlighted questions were not answered. Add an FAQ answer or a word below so the assistant understands them next time.">
        <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-md">
          <div className="rounded-xl border border-line bg-ink/40 p-3">
            <p className="text-2xl font-semibold text-cream">{questions.week}</p>
            <p className="text-xs text-mist">questions in the last 7 days</p>
          </div>
          <div className={`rounded-xl border p-3 ${questions.unanswered ? "border-red-400/40 bg-red-500/10" : "border-line bg-ink/40"}`}>
            <p className="text-2xl font-semibold text-cream">{questions.unanswered}</p>
            <p className="text-xs text-mist">not answered in the last 7 days</p>
          </div>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Link href={link("all")} className={chip(filter === "all")}>
            All
          </Link>
          <Link href={link("unanswered")} className={chip(filter === "unanswered")}>
            Not answered
          </Link>
          <form action="/admin/assistant" className="ml-auto flex gap-2">
            {filter === "unanswered" && <input type="hidden" name="show" value="unanswered" />}
            <label htmlFor="aq" className="sr-only">
              Search questions
            </label>
            <input id="aq" name="q" defaultValue={q} placeholder="Search questions" className="field min-h-10 w-52 py-1.5" />
            <button className="btn btn-ghost min-h-10 px-4">Search</button>
          </form>
        </div>
        {questions.rows.length === 0 ? (
          <EmptyState>No questions yet{filter === "unanswered" ? " that were not answered" : ""}.</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-ink/50 text-left text-xs tracking-wide text-mist uppercase">
                <tr>
                  <th className="px-3 py-2 font-medium">When</th>
                  <th className="px-3 py-2 font-medium">Question</th>
                  <th className="px-3 py-2 font-medium">Lang</th>
                  <th className="px-3 py-2 font-medium">Result</th>
                  <th className="px-3 py-2 font-medium">Vehicle found</th>
                </tr>
              </thead>
              <tbody>
                {questions.rows.map((r) => (
                  <tr key={r.id} className={`border-t border-line ${r.answered ? "" : "bg-red-500/10"}`}>
                    <td className="px-3 py-2 whitespace-nowrap text-mist">{when(r.createdAt)}</td>
                    <td className="px-3 py-2 text-cream">
                      {!r.answered && <span className="sr-only">Not answered: </span>}
                      {r.question}
                    </td>
                    <td className="px-3 py-2 text-mist">{LANG_LABEL[r.lang] ?? r.lang}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${r.answered ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/20 text-red-200"}`}>
                        {RESULT_LABEL[r.result] ?? r.result}
                      </span>
                      {r.intent && <span className="ml-1.5 text-xs text-mist">{r.intent.replace(/_/g, " ")}</span>}
                    </td>
                    <td className="px-3 py-2 text-mist">{r.model ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-mist">
          <span>
            Showing {questions.rows.length} of {questions.total}.
          </span>
          <DeleteOldQuestions />
        </div>
      </Section>

      <Section title="FAQ answers" description="Questions about your business (leasing, import, warranty…). When a visitor's question contains the keywords, the assistant shows this answer in their language.">
        <FaqAdmin faqs={faqs} />
      </Section>

      <Section
        title="Extra words"
        description="Teach the assistant new words: a word for a kind of question (e.g. “mileage eka” = fuel economy), a feature (e.g. “smart key” = keyless entry) or a model (e.g. “axiya” = Corolla Axio). Sinhala and Tamil words work too. Built-in words are in lib/assistant/synonyms.ts."
      >
        <SynonymAdmin synonyms={synonyms} features={targets.features} models={targets.models} />
      </Section>
    </div>
  );
}
