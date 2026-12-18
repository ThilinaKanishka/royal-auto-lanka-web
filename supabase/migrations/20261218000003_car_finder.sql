-- ---------------------------------------------------------------------------
-- "Which car suits me?" quiz
--
-- car_finder_generations: one row per generation with at least one published
-- grade, summing up its variants. security_invoker makes the view use the
-- caller's Row Level Security, so the public only sees published grades.
-- (Ground clearance is not in the specs data; the quiz uses body type and
-- 4WD for rough roads instead.)
-- ---------------------------------------------------------------------------

create or replace view public.car_finder_generations
with (security_invoker = true)
as
select
  gr.generation_id,
  max(v.seats)                                                         as seats_max,
  coalesce(array_agg(distinct v.fuel_type) filter (where v.fuel_type is not null), '{}') as fuels,
  max(v.fuel_economy_kmpl)                                             as best_kmpl,
  coalesce(bool_or(v.drive_type = '4wd'), false)                       as has_4wd,
  min(v.engine_cc)                                                     as min_cc,
  max(v.engine_cc)                                                     as max_cc
from public.car_grades gr
join public.car_grade_variants v on v.grade_id = gr.id
group by gr.generation_id;

grant select on public.car_finder_generations to anon, authenticated;

-- Default scoring weights (editable in Admin › Tools › Car finder quiz)
insert into public.settings (key, value)
values (
  'car_finder',
  '{
    "weights": { "budget": 3, "seats": 3, "fuel": 2, "body": 2, "economy": 1.5, "roads": 1.5, "priority": 2 },
    "lowMaintenanceBrands": ["Toyota", "Honda", "Suzuki", "Nissan", "Daihatsu", "Mitsubishi"],
    "strongResaleBrands": ["Toyota", "Honda", "Suzuki"]
  }'
)
on conflict (key) do nothing;
