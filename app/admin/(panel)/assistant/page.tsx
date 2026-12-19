import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { listExamples, listFaqs, listQuestions, listSynonyms, reviewAccuracy, synonymTargets, type QuestionFilter } from "@/lib/admin/assistant";
import { getAssistantCatalog } from "@/lib/data/assistant";
import { PageHeader, Section, EmptyState } from "@/components/admin/ui";
import { FaqAdmin, SynonymAdmin, DeleteOldQuestions } from "@/components/admin/assistant/AssistantAdmin";
import { ExampleList, QuestionReviewTable, type ReviewModel } from "@/components/admin/assistant/QuestionReview";
import { TIME_ZONE } from "@/lib/format";

export const metadata: Metadata = { title: "Assistant" };

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default async function AssistantAdminPage({ searchParams }: PageProps<"/admin/assistant">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter: QuestionFilter = sp.show === "unanswered" ? "unanswered" : sp.show === "unreviewed" ? "unreviewed" : "all";
  const q = typeof sp.q === "string" ? sp.q : "";
  const [questions, faqs, synonyms, targets, accuracy, examples, catalog] = await Promise.all([
    listQuestions(filter, q),
    listFaqs(),
    listSynonyms(),
    synonymTargets(),
    reviewAccuracy(),
    listExamples(),
    getAssistantCatalog(),
  ]);
  const models: ReviewModel[] = catalog.models
    .map((m) => ({
      slug: m.slug,
      label: `${m.brand} ${m.name}`,
      generations: m.generations.map((g) => ({ slug: g.slug, label: `${g.code}${g.start ? ` (${g.start}–${g.end ?? "now"})` : ""}` })),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const link = (show: QuestionFilter) => `/admin/assistant?${new URLSearchParams({ ...(show !== "all" ? { show } : {}), ...(q ? { q } : {}) })}`;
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

      <Section
        title="Recent questions"
        description="See what the assistant understood from each question. Teach it: “Mark as correct” when it understood right, “Correct this” to choose the right question type and vehicle. Both are added to its training examples and it relearns straight away. Highlighted questions were not answered."
      >
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-line bg-ink/40 p-3">
            <p className="text-2xl font-semibold text-cream">{questions.week}</p>
            <p className="text-xs text-mist">questions in the last 7 days</p>
          </div>
          <div className={`rounded-xl border p-3 ${questions.unanswered ? "border-red-400/40 bg-red-500/10" : "border-line bg-ink/40"}`}>
            <p className="text-2xl font-semibold text-cream">{questions.unanswered}</p>
            <p className="text-xs text-mist">not answered in the last 7 days</p>
          </div>
          {accuracy.map((a) => (
            <div key={a.days} className="rounded-xl border border-line bg-ink/40 p-3">
              <p className="text-2xl font-semibold text-cream">{a.percent === null ? "—" : `${a.percent}%`}</p>
              <p className="text-xs text-mist">
                accuracy, last {a.days} days
                <br />
                {a.reviewed ? `${a.correct} of ${a.reviewed} reviewed were right` : "review questions to see it"}
              </p>
            </div>
          ))}
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Link href={link("all")} className={chip(filter === "all")}>
            All
          </Link>
          <Link href={link("unanswered")} className={chip(filter === "unanswered")}>
            Not answered
          </Link>
          <Link href={link("unreviewed")} className={chip(filter === "unreviewed")}>
            Not reviewed
          </Link>
          <form action="/admin/assistant" className="ml-auto flex gap-2">
            {filter !== "all" && <input type="hidden" name="show" value={filter} />}
            <label htmlFor="aq" className="sr-only">
              Search questions
            </label>
            <input id="aq" name="q" defaultValue={q} placeholder="Search questions" className="field min-h-10 w-52 py-1.5" />
            <button className="btn btn-ghost min-h-10 px-4">Search</button>
          </form>
        </div>
        {questions.rows.length === 0 ? (
          <EmptyState>No questions yet{filter === "unanswered" ? " that were not answered" : filter === "unreviewed" ? " that need a review" : ""}.</EmptyState>
        ) : (
          <QuestionReviewTable rows={questions.rows.map((r) => ({ ...r, when: when(r.createdAt) }))} models={models} />
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-mist">
          <span>
            Showing {questions.rows.length} of {questions.total}.
          </span>
          <DeleteOldQuestions />
        </div>
      </Section>

      <Section
        title="Training examples"
        description={`The assistant learns what kind of question was asked from these examples (in English, Sinhala, Tamil and Singlish). ${
          examples.missing
            ? "The examples table is not in the database yet: run the latest migration. Until then the built-in examples are used."
            : `${examples.total} examples: ${examples.counts.seed ?? 0} starting examples, ${examples.counts.correction ?? 0} corrected, ${examples.counts.confirmed ?? 0} marked correct.`
        }`}
      >
        <ExampleList examples={examples.recent} models={models} />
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
