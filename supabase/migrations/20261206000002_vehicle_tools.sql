-- =============================================================================
--  Phase 3 — Vehicle information tools
--    * brands, models and model specs  (Grade Comparisons + Vehicle Comparisons)
--    * grades, features and the grade/feature grid
--    * shipping schedule (Japan -> Colombo)
--    * production ranges (Manufacture Year Check)
--    * settings (small key/value store, also used by later phases)
--    * tool_searches (what visitors look up; no personal data)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Settings: one JSON value per key. Public can read (only public values are
-- stored here); admins write.
-- ---------------------------------------------------------------------------
create table public.settings (
  key        text primary key,
  value      jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

alter table public.settings enable row level security;
create policy "settings: public read" on public.settings for select to anon, authenticated using (true);
create policy "settings: admins write" on public.settings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.settings to anon, authenticated;
grant insert, update, delete on public.settings to authenticated;

-- ---------------------------------------------------------------------------
-- Brands and models
-- ---------------------------------------------------------------------------
create table public.car_brands (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (length(trim(name)) > 0),
  sort_order int  not null default 0,
  created_at timestamptz not null default now()
);

create table public.car_models (
  id                uuid primary key default gen_random_uuid(),
  brand_id          uuid not null references public.car_brands (id) on delete cascade,
  name              text not null check (length(trim(name)) > 0),
  -- used in links, e.g. ?models=vezel,yaris-cross
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  image             text,
  published         boolean not null default true,
  sort_order        int not null default 0,
  -- Vehicle Comparison specs (null = not entered)
  price_min         bigint check (price_min >= 0),
  price_max         bigint check (price_max >= 0),
  engine            jsonb not null default '{"en": ""}' check (public.is_localized(engine)),
  fuel              text check (fuel in ('petrol', 'diesel', 'hybrid', 'electric')),
  fuel_economy_kmpl numeric(5, 1) check (fuel_economy_kmpl > 0),
  length_mm         int check (length_mm > 0),
  width_mm          int check (width_mm > 0),
  height_mm         int check (height_mm > 0),
  boot_litres       int check (boot_litres >= 0),
  seats             int check (seats between 1 and 60),
  -- one item per line
  safety            jsonb not null default '{"en": ""}' check (public.is_localized(safety)),
  pros              jsonb not null default '{"en": ""}' check (public.is_localized(pros)),
  cons              jsonb not null default '{"en": ""}' check (public.is_localized(cons)),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index car_models_brand_idx on public.car_models (brand_id, sort_order);
create trigger car_models_set_updated_at before update on public.car_models
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Grades and the feature grid
-- ---------------------------------------------------------------------------
create table public.model_grades (
  id         uuid primary key default gen_random_uuid(),
  model_id   uuid not null references public.car_models (id) on delete cascade,
  -- grade names are proper names (e.g. "e:HEV Z") and are not translated
  name       text not null check (length(trim(name)) > 0),
  image      text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index model_grades_model_idx on public.model_grades (model_id, sort_order);

create table public.model_features (
  id         uuid primary key default gen_random_uuid(),
  model_id   uuid not null references public.car_models (id) on delete cascade,
  section    text not null check (section in ('engine', 'safety', 'comfort', 'exterior', 'technology')),
  label      jsonb not null check (public.is_localized(label)),
  sort_order int not null default 0
);
create index model_features_model_idx on public.model_features (model_id, section, sort_order);

-- One cell of the grid: a tick, a cross or a short text value.
create table public.grade_feature_values (
  grade_id   uuid not null references public.model_grades (id) on delete cascade,
  feature_id uuid not null references public.model_features (id) on delete cascade,
  kind       text not null check (kind in ('yes', 'no', 'text')),
  text       jsonb not null default '{"en": ""}' check (public.is_localized(text)),
  primary key (grade_id, feature_id)
);
create index grade_feature_values_feature_idx on public.grade_feature_values (feature_id);

-- ---------------------------------------------------------------------------
-- Shipping schedule
-- ---------------------------------------------------------------------------
create table public.shipping_schedules (
  id             uuid primary key default gen_random_uuid(),
  vessel_name    text not null check (length(trim(vessel_name)) > 0),
  departure_port text not null check (length(trim(departure_port)) > 0),
  departure_date date not null,
  eta_colombo    date,
  status         text not null default 'scheduled' check (status in ('scheduled', 'departed', 'arrived', 'delayed')),
  notes          jsonb not null default '{"en": ""}' check (public.is_localized(notes)),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index shipping_schedules_date_idx on public.shipping_schedules (departure_date);
create trigger shipping_schedules_set_updated_at before update on public.shipping_schedules
  for each row execute function public.set_updated_at();

-- "Last updated" shown on the website: any change to the schedule (including a
-- delete) stamps settings.shipping_schedule.
create or replace function public.touch_shipping_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.settings (key, value, updated_at)
  values ('shipping_schedule', jsonb_build_object('updated_at', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
  return null;
end;
$$;
create trigger shipping_schedules_touch
  after insert or update or delete on public.shipping_schedules
  for each statement execute function public.touch_shipping_updated();

-- ---------------------------------------------------------------------------
-- Production ranges (Manufacture Year Check). NOT publicly readable: the
-- website looks a chassis number up on the server, so the table cannot be
-- downloaded as a whole.
-- ---------------------------------------------------------------------------
create table public.production_ranges (
  id           uuid primary key default gen_random_uuid(),
  chassis_code text not null check (chassis_code ~ '^[A-Z0-9]+$'),
  serial_from  int  not null check (serial_from >= 0),
  serial_to    int  not null,
  year         int  not null check (year between 1950 and 2100),
  month        int  check (month between 1 and 12),
  model_name   text not null check (length(trim(model_name)) > 0),
  grade        text,
  created_at   timestamptz not null default now(),
  check (serial_to >= serial_from)
);
create index production_ranges_lookup_idx on public.production_ranges (chassis_code, serial_from, serial_to);

-- ---------------------------------------------------------------------------
-- Searches made in the tools (for "most searched" on the dashboard).
-- Written by the server only; admins read.
-- ---------------------------------------------------------------------------
create table public.tool_searches (
  id         bigint generated always as identity primary key,
  tool       text not null check (tool in ('grade_comparison', 'vehicle_comparison', 'manufacture_year', 'tax_calculator', 'fuel_calculator')),
  term       text not null check (length(term) between 1 and 80),
  matched    boolean,
  created_at timestamptz not null default now()
);
create index tool_searches_created_idx on public.tool_searches (created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.car_brands enable row level security;
alter table public.car_models enable row level security;
alter table public.model_grades enable row level security;
alter table public.model_features enable row level security;
alter table public.grade_feature_values enable row level security;
alter table public.shipping_schedules enable row level security;
alter table public.production_ranges enable row level security;
alter table public.tool_searches enable row level security;

create policy "car_brands: public read" on public.car_brands for select to anon, authenticated using (true);
create policy "car_models: public reads published" on public.car_models for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy "model_grades: public read" on public.model_grades for select to anon, authenticated
  using (exists (select 1 from public.car_models m where m.id = model_id and (m.published or (select public.is_admin()))));
create policy "model_features: public read" on public.model_features for select to anon, authenticated
  using (exists (select 1 from public.car_models m where m.id = model_id and (m.published or (select public.is_admin()))));
create policy "grade_feature_values: public read" on public.grade_feature_values for select to anon, authenticated
  using (exists (
    select 1 from public.model_features f join public.car_models m on m.id = f.model_id
    where f.id = feature_id and (m.published or (select public.is_admin()))
  ));
create policy "shipping_schedules: public read" on public.shipping_schedules for select to anon, authenticated using (true);
create policy "production_ranges: admins read" on public.production_ranges for select to authenticated using ((select public.is_admin()));
create policy "tool_searches: admins read" on public.tool_searches for select to authenticated using ((select public.is_admin()));

-- Admins write everything
create policy "car_brands: admins write" on public.car_brands for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "car_models: admins write" on public.car_models for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "model_grades: admins write" on public.model_grades for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "model_features: admins write" on public.model_features for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "grade_feature_values: admins write" on public.grade_feature_values for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "shipping_schedules: admins write" on public.shipping_schedules for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "production_ranges: admins write" on public.production_ranges for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "tool_searches: admins delete" on public.tool_searches for delete to authenticated using ((select public.is_admin()));

grant select on public.car_brands, public.car_models, public.model_grades, public.model_features,
  public.grade_feature_values, public.shipping_schedules to anon, authenticated;
grant select on public.production_ranges, public.tool_searches to authenticated;
grant insert, update, delete on public.car_brands, public.car_models, public.model_grades, public.model_features,
  public.grade_feature_values, public.shipping_schedules, public.production_ranges to authenticated;
grant delete on public.tool_searches to authenticated;

-- Starting brands (add more in the admin panel)
insert into public.car_brands (name, sort_order) values
  ('Toyota', 1), ('Honda', 2), ('Nissan', 3), ('Suzuki', 4), ('Mitsubishi', 5),
  ('Mazda', 6), ('Subaru', 7), ('Daihatsu', 8), ('Lexus', 9)
on conflict (name) do nothing;
