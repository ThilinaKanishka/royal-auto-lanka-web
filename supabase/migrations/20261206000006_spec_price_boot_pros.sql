-- Vehicle specs: boot space per grade; Sri Lankan price range, and pros and
-- cons (EN / SI / TA) per generation. All are optional: empty shows "-".

-- A list of { "en", "si", "ta" } items, e.g. pros and cons
create or replace function public.is_localized_list(value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(value) = 'array'
    and jsonb_array_length(value) <= 20
    and not exists (
      select 1 from jsonb_array_elements(value) e
      where not public.is_localized(e)
         or jsonb_typeof(e -> 'en') <> 'string'
         or length(trim(e ->> 'en')) not between 1 and 200
    );
$$;

alter table public.car_grades
  add column boot_l int check (boot_l between 0 and 5000);

alter table public.car_generations
  -- price of a used / reconditioned one in Sri Lanka, in rupees
  add column price_min_lkr    bigint check (price_min_lkr between 1 and 999999999999),
  add column price_max_lkr    bigint check (price_max_lkr between 1 and 999999999999),
  add column price_updated_on date,
  add column pros             jsonb not null default '[]' check (public.is_localized_list(pros)),
  add column cons             jsonb not null default '[]' check (public.is_localized_list(cons)),
  add constraint car_generations_price_order
    check (price_min_lkr is null or price_max_lkr is null or price_max_lkr >= price_min_lkr);
