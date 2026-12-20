-- =============================================================================
-- Vehicle Assistant: training examples for the intent classifier (no AI
-- service; the classifier is trained on our server from this table), and the
-- admin's review of logged questions ("Correct this" / "Mark as correct").
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Example questions. lang: en, si, ta, or singlish (English letters).
-- intent is one of the assistant's intents (checked by the app); brand, model
-- (model slug), generation (generation slug), grade and feature are optional.
-- source: seed (from the migration), correction ("Correct this"),
-- confirmed ("Mark as correct") or admin (added by hand).
-- ---------------------------------------------------------------------------
create table public.assistant_examples (
  id          bigint generated always as identity primary key,
  question    text not null check (length(trim(question)) between 1 and 300),
  lang        text not null check (lang in ('en', 'si', 'ta', 'singlish')),
  intent      text not null check (intent ~ '^[a-z_]+$' and length(intent) <= 40),
  brand       text check (length(brand) <= 60),
  model       text check (length(model) <= 120),
  generation  text check (length(generation) <= 120),
  grade       text check (length(grade) <= 120),
  feature     text check (length(feature) <= 80),
  source      text not null default 'admin' check (source in ('seed', 'correction', 'confirmed', 'admin')),
  question_id bigint references public.assistant_questions (id) on delete set null,
  created_at  timestamptz not null default now()
);
-- The same question can't be taught twice with the same intent
create unique index assistant_examples_unique on public.assistant_examples (lower(trim(question)), intent);
create index assistant_examples_created_idx on public.assistant_examples (created_at desc);

-- ---------------------------------------------------------------------------
-- What the assistant understood, and the admin's review, on each logged question.
-- understood_by: rules, classifier, context (follow-up), ask (asked back), none.
-- ---------------------------------------------------------------------------
alter table public.assistant_questions
  add column model_slug         text check (length(model_slug) <= 120),
  add column generation_slug    text check (length(generation_slug) <= 120),
  add column understood_by      text check (understood_by in ('rules', 'classifier', 'context', 'ask', 'none')),
  add column confidence         real check (confidence between 0 and 1),
  add column review             text check (review in ('correct', 'corrected')),
  add column correct_intent     text check (length(correct_intent) <= 40),
  add column correct_model      text check (length(correct_model) <= 120),
  add column correct_generation text check (length(correct_generation) <= 120),
  add column reviewed_at        timestamptz;

create index assistant_questions_reviewed_idx on public.assistant_questions (created_at desc) where review is not null;

-- ---------------------------------------------------------------------------
-- Row Level Security: examples may contain visitors' questions, so only admins
-- read them; the server reads them with the service role to train.
-- ---------------------------------------------------------------------------
alter table public.assistant_examples enable row level security;

create policy "assistant_examples: admins all" on public.assistant_examples for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "assistant_questions: admins update" on public.assistant_questions for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select, insert, update, delete on public.assistant_examples to authenticated;
grant update (review, correct_intent, correct_model, correct_generation, reviewed_at) on public.assistant_questions to authenticated;
