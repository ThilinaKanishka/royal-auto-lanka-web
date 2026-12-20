-- =============================================================================
-- Vehicle Assistant (free chat, no AI): FAQ answers, extra synonyms, and a log
-- of the questions asked (question text and result type only, no personal data).
-- Adds trigram and full-text indexes for fast search.
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- FAQ answers written by the admin. Keywords in any language point to the
-- answer; question and answer have EN / SI / TA (empty SI / TA show English).
-- ---------------------------------------------------------------------------
create table public.assistant_faqs (
  id         uuid primary key default gen_random_uuid(),
  keywords   text[] not null default '{}'
             check (cardinality(keywords) between 1 and 40 and length(array_to_string(keywords, '')) <= 2000),
  question   jsonb not null default '{"en": ""}' check (public.is_localized(question)),
  answer     jsonb not null check (public.is_localized(answer) and length(trim(answer ->> 'en')) between 1 and 2000),
  active     boolean not null default true,
  sort_order int not null default 0,
  search     tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger assistant_faqs_set_updated_at
  before update on public.assistant_faqs
  for each row execute function public.set_updated_at();

-- Full-text search over keywords and the question in all languages ('simple'
-- keeps Sinhala and Tamil words as they are).
create or replace function public.assistant_faqs_search_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search := to_tsvector('simple',
    array_to_string(new.keywords, ' ') || ' ' ||
    coalesce(new.question ->> 'en', '') || ' ' || coalesce(new.question ->> 'si', '') || ' ' || coalesce(new.question ->> 'ta', ''));
  return new;
end;
$$;

create trigger assistant_faqs_search
  before insert or update of keywords, question on public.assistant_faqs
  for each row execute function public.assistant_faqs_search_update();

create index assistant_faqs_search_idx on public.assistant_faqs using gin (search);

-- ---------------------------------------------------------------------------
-- Extra words added by the admin. kind = intent (e.g. 'fuel_economy'),
-- feature (a feature key, e.g. 'push_start') or model (a model slug).
-- ---------------------------------------------------------------------------
create table public.assistant_synonyms (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('intent', 'feature', 'model')),
  target     text not null check (target ~ '^[a-z0-9]+([_-][a-z0-9]+)*$' and length(target) <= 80),
  word       text not null check (length(trim(word)) between 1 and 60),
  created_at timestamptz not null default now()
);
create unique index assistant_synonyms_unique on public.assistant_synonyms (kind, target, lower(trim(word)));

-- ---------------------------------------------------------------------------
-- Questions asked (no name, phone, IP or browser details).
-- ---------------------------------------------------------------------------
create table public.assistant_questions (
  id         bigint generated always as identity primary key,
  question   text not null check (length(question) between 1 and 300),
  lang       text not null check (lang in ('en', 'si', 'ta')),
  intent     text check (length(intent) <= 40),
  result     text not null check (result in ('answer', 'missing', 'clarify', 'stock', 'nostock', 'compare', 'chassis', 'faq', 'nomatch', 'small_talk', 'error')),
  answered   boolean not null,
  model      text check (length(model) <= 200),
  created_at timestamptz not null default now()
);
create index assistant_questions_created_idx on public.assistant_questions (created_at desc);
create index assistant_questions_unanswered_idx on public.assistant_questions (created_at desc) where not answered;
create index assistant_questions_trgm_idx on public.assistant_questions using gin (lower(question) extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Inventory search for "do you have …": trigram index on brand + model.
-- ---------------------------------------------------------------------------
create index vehicles_name_trgm_idx on public.vehicles using gin ((lower(brand || ' ' || model)) extensions.gin_trgm_ops);

-- Vehicles for sale whose brand + model is like `q` (spelling mistakes allowed),
-- optionally within a year range. Runs with the caller's rights (public sees
-- only published vehicles).
create or replace function public.assistant_find_stock(q text, year_from int default null, year_to int default null, max_rows int default 6)
returns setof public.vehicles
language sql
stable
security invoker
set search_path = ''
as $$
  select v.*
  from public.vehicles v
  where v.published and not v.sold
    and (
      lower(v.brand || ' ' || v.model) like '%' || lower(trim(q)) || '%'
      or extensions.word_similarity(lower(trim(q)), lower(v.brand || ' ' || v.model)) >= 0.6
    )
    and (year_from is null or v.manufacture_year >= year_from)
    and (year_to is null or v.manufacture_year <= year_to)
  order by extensions.word_similarity(lower(trim(q)), lower(v.brand || ' ' || v.model)) desc, v.added_date desc
  limit least(greatest(coalesce(max_rows, 6), 1), 12);
$$;

-- FAQ full-text search (any word of the question), best match first.
create or replace function public.assistant_search_faq(q text)
returns table (id uuid, rank real)
language sql
stable
security invoker
set search_path = ''
as $$
  with query as (
    select websearch_to_tsquery('simple', array_to_string(regexp_split_to_array(trim(q), '\s+'), ' or ')) as tq
  )
  select f.id, ts_rank(f.search, query.tq) as rank
  from public.assistant_faqs f, query
  where f.active and f.search @@ query.tq
  order by rank desc
  limit 3;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.assistant_faqs enable row level security;
alter table public.assistant_synonyms enable row level security;
alter table public.assistant_questions enable row level security;

create policy "assistant_faqs: public reads active" on public.assistant_faqs for select to anon, authenticated
  using (active or (select public.is_admin()));
create policy "assistant_faqs: admins write" on public.assistant_faqs for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "assistant_synonyms: public read" on public.assistant_synonyms for select to anon, authenticated using (true);
create policy "assistant_synonyms: admins write" on public.assistant_synonyms for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Questions are written by the server (service role) and read only by admins.
create policy "assistant_questions: admins read" on public.assistant_questions for select to authenticated using ((select public.is_admin()));
create policy "assistant_questions: admins delete" on public.assistant_questions for delete to authenticated using ((select public.is_admin()));

grant select on public.assistant_faqs, public.assistant_synonyms to anon, authenticated;
grant insert, update, delete on public.assistant_faqs, public.assistant_synonyms to authenticated;
grant select, delete on public.assistant_questions to authenticated;
grant execute on function public.assistant_find_stock(text, int, int, int) to anon, authenticated;
grant execute on function public.assistant_search_faq(text) to anon, authenticated;

-- Starting FAQ answers (edit or delete them in Admin → Assistant).
insert into public.assistant_faqs (keywords, question, answer, sort_order) values
  (array['leasing', 'loan', 'finance', 'installment', 'easy payment', 'lease', 'ලීසිං', 'ණය', 'லீசிங்', 'கடன்'],
   '{"en": "Do you help with leasing?", "si": "ලීසිං සඳහා උදව් කරනවද?", "ta": "லீசிங் வசதி உண்டா?"}',
   '{"en": "Yes. We work with leading leasing companies and can arrange leasing for most vehicles. Ask us on WhatsApp with the vehicle you like.", "si": "ඔව්. අපි ප්‍රමුඛ ලීසිං සමාගම් සමඟ කටයුතු කරන අතර බොහෝ වාහන සඳහා ලීසිං සකස් කළ හැක. ඔබ කැමති වාහනය සමඟ WhatsApp හරහා අපෙන් අසන්න.", "ta": "ஆம். முன்னணி லீசிங் நிறுவனங்களுடன் இணைந்து பெரும்பாலான வாகனங்களுக்கு லீசிங் ஏற்பாடு செய்கிறோம். உங்களுக்கு பிடித்த வாகனத்துடன் WhatsApp இல் கேளுங்கள்."}',
   1),
  (array['import', 'order from japan', 'auction', 'brand new', 'import karanna', 'ආනයනය', 'இறக்குமதி'],
   '{"en": "Can you import a vehicle for me?", "si": "මට වාහනයක් ආනයනය කර දෙන්න පුළුවන්ද?", "ta": "எனக்காக வாகனம் இறக்குமதி செய்ய முடியுமா?"}',
   '{"en": "Yes. Tell us the model, year and budget with the Find me a vehicle form or on WhatsApp, and we will look for it at the Japanese auctions.", "si": "ඔව්. Find me a vehicle පෝරමය හෝ WhatsApp හරහා මොඩලය, වර්ෂය සහ අයවැය අපට කියන්න. අපි ජපන් වෙන්දේසිවල එය සොයා බලන්නෙමු.", "ta": "ஆம். Find me a vehicle படிவம் அல்லது WhatsApp மூலம் மாடல், ஆண்டு மற்றும் பட்ஜெட்டைச் சொல்லுங்கள்; ஜப்பானிய ஏலங்களில் தேடுவோம்."}',
   2);
