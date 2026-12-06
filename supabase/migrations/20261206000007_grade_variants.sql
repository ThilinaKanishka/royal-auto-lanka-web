-- Grades are the main trims as the maker markets them (e.g. X, G, Z, Hybrid Z).
-- Engine, fuel, gearbox and 2WD / 4WD options are variants inside a grade and
-- carry the specs. Grades get a one-line description, models a tagline.

create table public.car_grade_variants (
  id                uuid primary key default gen_random_uuid(),
  grade_id          uuid not null references public.car_grades (id) on delete cascade,
  -- e.g. "1.5 Hybrid 2WD"
  name              text not null check (length(trim(name)) between 1 and 80),
  engine_code       text check (length(engine_code) <= 40),
  engine_cc         int check (engine_cc between 0 and 10000),
  fuel_type         text check (fuel_type in ('petrol', 'diesel', 'hybrid', 'plugin_hybrid', 'electric')),
  transmission      text check (transmission in ('manual', 'automatic', 'cvt', 'dct', 'amt')),
  drive_type        text check (drive_type in ('2wd', '4wd')),
  power_kw          numeric(6, 1) check (power_kw > 0),
  torque_nm         numeric(6, 1) check (torque_nm > 0),
  fuel_economy_kmpl numeric(5, 1) check (fuel_economy_kmpl > 0),
  fuel_economy_mode text check (fuel_economy_mode in ('10-15', 'JC08', 'WLTC')),
  length_mm         int check (length_mm between 1000 and 20000),
  width_mm          int check (width_mm between 500 and 5000),
  height_mm         int check (height_mm between 500 and 5000),
  wheelbase_mm      int check (wheelbase_mm between 500 and 10000),
  weight_kg         int check (weight_kg between 100 and 50000),
  seats             int check (seats between 1 and 60),
  boot_l            int check (boot_l between 0 and 5000),
  sort_order        int not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (grade_id, name),
  check (fuel_economy_kmpl is null or fuel_economy_mode is not null)
);
create index car_grade_variants_grade_idx on public.car_grade_variants (grade_id, sort_order);
create trigger car_grade_variants_set_updated_at before update on public.car_grade_variants
  for each row execute function public.set_updated_at();

-- Every existing grade keeps its specs as its first variant
insert into public.car_grade_variants (grade_id, name, engine_code, engine_cc, fuel_type, transmission, drive_type, power_kw, torque_nm,
  fuel_economy_kmpl, fuel_economy_mode, length_mm, width_mm, height_mm, wheelbase_mm, weight_kg, seats, boot_l, sort_order)
select id, left(name, 80), engine_code, engine_cc, fuel_type, transmission, drive_type, power_kw, torque_nm,
  fuel_economy_kmpl, fuel_economy_mode, length_mm, width_mm, height_mm, wheelbase_mm, weight_kg, seats, boot_l, 1
from public.car_grades;

alter table public.car_grades
  drop column engine_code, drop column engine_cc, drop column fuel_type, drop column transmission, drop column drive_type,
  drop column power_kw, drop column torque_nm, drop column fuel_economy_kmpl, drop column fuel_economy_mode,
  drop column length_mm, drop column width_mm, drop column height_mm, drop column wheelbase_mm,
  drop column weight_kg, drop column seats, drop column boot_l,
  -- one line written by us, e.g. "Entry grade with steel wheels and halogen lamps"
  add column description jsonb not null default '{"en": ""}' check (public.is_localized(description));

alter table public.car_models
  -- e.g. "Compact hybrid hatchback"
  add column tagline jsonb not null default '{"en": ""}' check (public.is_localized(tagline));

alter table public.car_grade_variants enable row level security;
create policy "car_grade_variants: public reads published" on public.car_grade_variants for select to anon, authenticated
  using (public.spec_grade_public(grade_id) or (select public.is_admin()));
create policy "car_grade_variants: admins write" on public.car_grade_variants for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.car_grade_variants to anon, authenticated;
grant insert, update, delete on public.car_grade_variants to authenticated;
