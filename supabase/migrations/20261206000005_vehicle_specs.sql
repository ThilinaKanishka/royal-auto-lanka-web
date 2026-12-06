-- =============================================================================
--  Vehicle specs: Brand → Model → Generation → Grade
--  (used by Grade Comparisons, Vehicle Comparisons and the Fuel Calculator)
-- =============================================================================
--  Replaces the first, simpler model/grade tables from 20261206000002 (they
--  only held test data). Every model, generation and grade has a data_status:
--    needs_review  imported or newly added, not on the website yet
--    published     shown on the website
--  A grade is public only when it, its generation and its model are published.
-- =============================================================================

drop table if exists public.grade_feature_values cascade;
drop table if exists public.model_features cascade;
drop table if exists public.model_grades cascade;
drop table if exists public.car_models cascade;

-- Brands: add a URL name (slug)
alter table public.car_brands add column if not exists slug text;
update public.car_brands set slug = trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g')) where slug is null;
alter table public.car_brands alter column slug set not null;
alter table public.car_brands add constraint car_brands_slug_key unique (slug);
alter table public.car_brands add constraint car_brands_slug_check check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

insert into public.car_brands (name, slug, sort_order) values
  ('Toyota', 'toyota', 1), ('Nissan', 'nissan', 2), ('Honda', 'honda', 3), ('Mitsubishi', 'mitsubishi', 4),
  ('Suzuki', 'suzuki', 5), ('Mazda', 'mazda', 6), ('Daihatsu', 'daihatsu', 7), ('Subaru', 'subaru', 8)
on conflict (name) do nothing;
update public.car_brands set sort_order = case name
  when 'Toyota' then 1 when 'Nissan' then 2 when 'Honda' then 3 when 'Mitsubishi' then 4
  when 'Suzuki' then 5 when 'Mazda' then 6 when 'Daihatsu' then 7 when 'Subaru' then 8 else sort_order end;

-- ---------------------------------------------------------------------------
-- Models, e.g. Nissan Sunny
-- ---------------------------------------------------------------------------
create table public.car_models (
  id          uuid primary key default gen_random_uuid(),
  brand_id    uuid not null references public.car_brands (id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 80),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order  int  not null default 0,
  data_status text not null default 'needs_review' check (data_status in ('needs_review', 'published')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (brand_id, name)
);
create index car_models_brand_idx on public.car_models (brand_id, sort_order);
create trigger car_models_set_updated_at before update on public.car_models
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Generations, e.g. Sunny B15 (FB15, QB15, JB15), known in Sri Lanka as "FB15"
-- ---------------------------------------------------------------------------
create table public.car_generations (
  id               uuid primary key default gen_random_uuid(),
  model_id         uuid not null references public.car_models (id) on delete cascade,
  code             text not null check (length(trim(code)) between 1 and 40),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  chassis_codes    text[] not null default '{}',
  local_name       text check (local_name is null or length(trim(local_name)) between 1 and 60),
  production_start int check (production_start between 1950 and 2100),
  production_end   int check (production_end between 1950 and 2100),  -- null = still made
  body_type        text check (body_type in ('sedan', 'hatchback', 'wagon', 'suv', 'minivan', 'van', 'pickup', 'coupe', 'convertible')),
  sort_order       int  not null default 0,
  data_status      text not null default 'needs_review' check (data_status in ('needs_review', 'published')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (model_id, code),
  check (production_end is null or production_start is null or production_end >= production_start)
);
create index car_generations_model_idx on public.car_generations (model_id, sort_order);
create trigger car_generations_set_updated_at before update on public.car_generations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Grades, e.g. "1.5 EX Saloon". Empty (null) values show "-" on the website.
-- ---------------------------------------------------------------------------
create table public.car_grades (
  id                uuid primary key default gen_random_uuid(),
  generation_id     uuid not null references public.car_generations (id) on delete cascade,
  name              text not null check (length(trim(name)) between 1 and 80),
  slug              text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  engine_code       text check (length(engine_code) <= 40),
  engine_cc         int check (engine_cc between 0 and 10000),
  fuel_type         text check (fuel_type in ('petrol', 'diesel', 'hybrid', 'plugin_hybrid', 'electric')),
  transmission      text check (transmission in ('manual', 'automatic', 'cvt', 'dct', 'amt')),
  drive_type        text check (drive_type in ('2wd', '4wd')),
  power_kw          numeric(6, 1) check (power_kw > 0),
  torque_nm         numeric(6, 1) check (torque_nm > 0),
  fuel_economy_kmpl numeric(5, 1) check (fuel_economy_kmpl > 0),
  -- the Japanese test the economy figure comes from
  fuel_economy_mode text check (fuel_economy_mode in ('10-15', 'JC08', 'WLTC')),
  length_mm         int check (length_mm between 1000 and 20000),
  width_mm          int check (width_mm between 500 and 5000),
  height_mm         int check (height_mm between 500 and 5000),
  wheelbase_mm      int check (wheelbase_mm between 500 and 10000),
  weight_kg         int check (weight_kg between 100 and 50000),
  seats             int check (seats between 1 and 60),
  sort_order        int  not null default 0,
  data_status       text not null default 'needs_review' check (data_status in ('needs_review', 'published')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (generation_id, name),
  unique (generation_id, slug),
  check (fuel_economy_kmpl is null or fuel_economy_mode is not null)
);
create index car_grades_generation_idx on public.car_grades (generation_id, sort_order);
create trigger car_grades_set_updated_at before update on public.car_grades
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Feature list of a generation and the tick / cross / value of each grade.
-- `key` (e.g. "abs", "airbags") is the same across generations, so Vehicle
-- Comparisons can line up features of different vehicles.
-- ---------------------------------------------------------------------------
create table public.car_features (
  id            uuid primary key default gen_random_uuid(),
  generation_id uuid not null references public.car_generations (id) on delete cascade,
  key           text not null check (key ~ '^[a-z0-9]+(_[a-z0-9]+)*$'),
  section       text not null check (section in ('safety', 'comfort', 'exterior', 'technology')),
  label         jsonb not null check (public.is_localized(label)),
  sort_order    int not null default 0,
  unique (generation_id, key)
);
create index car_features_generation_idx on public.car_features (generation_id, section, sort_order);

create table public.car_grade_features (
  grade_id   uuid not null references public.car_grades (id) on delete cascade,
  feature_id uuid not null references public.car_features (id) on delete cascade,
  kind       text not null check (kind in ('yes', 'no', 'text')),
  text       jsonb not null default '{"en": ""}' check (public.is_localized(text)),
  primary key (grade_id, feature_id)
);
create index car_grade_features_feature_idx on public.car_grade_features (feature_id);

-- ---------------------------------------------------------------------------
-- Photos of a generation or of a grade
-- ---------------------------------------------------------------------------
create table public.car_spec_images (
  id            uuid primary key default gen_random_uuid(),
  generation_id uuid references public.car_generations (id) on delete cascade,
  grade_id      uuid references public.car_grades (id) on delete cascade,
  category      text not null check (category in ('exterior_front', 'exterior_side', 'exterior_rear', 'interior', 'dashboard', 'seats', 'boot')),
  url           text not null check (length(url) <= 1000),
  -- e.g. "Photo: Jane Doe / Wikimedia Commons" and "CC BY-SA 4.0"
  credit        text check (length(credit) <= 300),
  license       text check (length(license) <= 120),
  -- where the import script downloaded it from (so it is not downloaded twice)
  source_url    text check (length(source_url) <= 1000),
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  check ((generation_id is null) <> (grade_id is null))
);
create index car_spec_images_generation_idx on public.car_spec_images (generation_id, sort_order) where generation_id is not null;
create index car_spec_images_grade_idx on public.car_spec_images (grade_id, sort_order) where grade_id is not null;
create unique index car_spec_images_generation_source_key on public.car_spec_images (generation_id, source_url) where generation_id is not null and source_url is not null;
create unique index car_spec_images_grade_source_key on public.car_spec_images (grade_id, source_url) where grade_id is not null and source_url is not null;

-- ---------------------------------------------------------------------------
-- Who may see what. SECURITY DEFINER helpers so the checks don't depend on
-- the RLS of the parent tables (and stay fast).
-- ---------------------------------------------------------------------------
create or replace function public.spec_generation_public(gen uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.car_generations g join public.car_models m on m.id = g.model_id
    where g.id = gen and g.data_status = 'published' and m.data_status = 'published'
  );
$$;

create or replace function public.spec_grade_public(grade uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.car_grades gr
    where gr.id = grade and gr.data_status = 'published' and public.spec_generation_public(gr.generation_id)
  );
$$;
grant execute on function public.spec_generation_public(uuid), public.spec_grade_public(uuid) to anon, authenticated;

alter table public.car_models enable row level security;
alter table public.car_generations enable row level security;
alter table public.car_grades enable row level security;
alter table public.car_features enable row level security;
alter table public.car_grade_features enable row level security;
alter table public.car_spec_images enable row level security;

create policy "car_models: public reads published" on public.car_models for select to anon, authenticated
  using (data_status = 'published' or (select public.is_admin()));
create policy "car_generations: public reads published" on public.car_generations for select to anon, authenticated
  using (public.spec_generation_public(id) or (select public.is_admin()));
create policy "car_grades: public reads published" on public.car_grades for select to anon, authenticated
  using (public.spec_grade_public(id) or (select public.is_admin()));
create policy "car_features: public reads published" on public.car_features for select to anon, authenticated
  using (public.spec_generation_public(generation_id) or (select public.is_admin()));
create policy "car_grade_features: public reads published" on public.car_grade_features for select to anon, authenticated
  using (public.spec_grade_public(grade_id) or (select public.is_admin()));
create policy "car_spec_images: public reads published" on public.car_spec_images for select to anon, authenticated
  using (
    (generation_id is not null and public.spec_generation_public(generation_id))
    or (grade_id is not null and public.spec_grade_public(grade_id))
    or (select public.is_admin())
  );

create policy "car_models: admins write" on public.car_models for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "car_generations: admins write" on public.car_generations for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "car_grades: admins write" on public.car_grades for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "car_features: admins write" on public.car_features for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "car_grade_features: admins write" on public.car_grade_features for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "car_spec_images: admins write" on public.car_spec_images for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.car_models, public.car_generations, public.car_grades, public.car_features,
  public.car_grade_features, public.car_spec_images to anon, authenticated;
grant insert, update, delete on public.car_models, public.car_generations, public.car_grades, public.car_features,
  public.car_grade_features, public.car_spec_images to authenticated;
