-- Chassis Number Check, step 1: the manufacturer plate details of each grade.
--
-- Variants (2WD / 4WD) get the model codes (katashiki, e.g. DBA-NZT260; a
-- grade sold in several facelift periods has several), tyre sizes and wheel
-- sizes. Grades get the interior (seat material, interior colour) and the body
-- colours offered: [{ "ja": "スーパーホワイトII", "en": "Super White II",
-- "code": "040", "option": true }] ("code" and "option" optional).

alter table public.car_grade_variants
  add column model_codes        text[] not null default '{}'
    check (cardinality(model_codes) <= 20 and array_to_string(model_codes, '') ~ '^[A-Z0-9-]*$'),
  add column tyre_front         text check (length(tyre_front) <= 40),
  add column tyre_rear          text check (length(tyre_rear) <= 40),
  add column wheel_size_in      int check (wheel_size_in between 8 and 30),
  add column wheel_size_rear_in int check (wheel_size_rear_in between 8 and 30);

-- Chassis check looks a model code up across all grades
create index car_grade_variants_model_codes_idx on public.car_grade_variants using gin (model_codes);

alter table public.car_grades
  add column seat_material   jsonb check (seat_material is null or public.is_localized(seat_material)),
  add column interior_colour jsonb check (interior_colour is null or public.is_localized(interior_colour)),
  add column colours         jsonb not null default '[]' check (jsonb_typeof(colours) = 'array' and jsonb_array_length(colours) <= 60);
