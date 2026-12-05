-- =============================================================================
--  Phase 2 — Articles (blog) and article categories
-- =============================================================================
--  * Text is stored as {"en": "...", "si": "...", "ta": "..."}; empty si / ta
--    fall back to English on the website.
--  * content holds sanitised HTML from the rich text editor, per language.
--  * The public sees an article only when status = 'published' AND its
--    published_at time has passed (scheduled publishing).
-- =============================================================================

create table public.article_categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       jsonb not null check (public.is_localized(name)),
  sort_order int  not null default 0,
  created_at timestamptz not null default now()
);

create table public.articles (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           jsonb not null check (public.is_localized(title)),
  excerpt         jsonb not null default '{"en": ""}' check (public.is_localized(excerpt)),
  content         jsonb not null default '{"en": ""}' check (public.is_localized(content)),
  cover_image     text,
  category_id     uuid references public.article_categories (id) on delete set null,
  seo_title       jsonb not null default '{"en": ""}' check (public.is_localized(seo_title)),
  seo_description jsonb not null default '{"en": ""}' check (public.is_localized(seo_description)),
  status          text not null default 'draft' check (status in ('draft', 'published')),
  -- when the article goes live; a future time = scheduled
  published_at    timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index articles_public_idx on public.articles (status, published_at desc);
create index articles_category_idx on public.articles (category_id);

create trigger articles_set_updated_at
  before update on public.articles
  for each row execute function public.set_updated_at();

alter table public.article_categories enable row level security;
alter table public.articles enable row level security;

create policy "article_categories: public read"
  on public.article_categories for select
  to anon, authenticated
  using (true);

create policy "article_categories: admins write"
  on public.article_categories for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "articles: public reads published"
  on public.articles for select
  to anon, authenticated
  using ((status = 'published' and published_at <= now()) or (select public.is_admin()));

create policy "articles: admins insert"
  on public.articles for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "articles: admins update"
  on public.articles for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "articles: admins delete"
  on public.articles for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.article_categories, public.articles to anon, authenticated;
grant insert, update, delete on public.article_categories, public.articles to authenticated;

-- Starting categories (rename or add more in the admin panel)
insert into public.article_categories (slug, name, sort_order) values
  ('vehicle-guides', '{"en": "Vehicle Guides", "si": "වාහන මාර්ගෝපදේශ", "ta": "வாகன வழிகாட்டிகள்"}', 1),
  ('auction-sheets', '{"en": "Auction Sheets", "si": "වෙන්දේසි පත්‍ර", "ta": "ஏல தாள்கள்"}', 2),
  ('colours', '{"en": "Colours", "si": "වර්ණ", "ta": "நிறங்கள்"}', 3),
  ('news', '{"en": "News", "si": "පුවත්", "ta": "செய்திகள்"}', 4)
on conflict (slug) do nothing;
