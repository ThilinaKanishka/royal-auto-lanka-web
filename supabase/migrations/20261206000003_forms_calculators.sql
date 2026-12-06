-- =============================================================================
--  Phase 4: calculators, auction sheet help, customer forms, test drives and
--  price drop alerts.
-- =============================================================================
--  * tax_components / tax_bands   import tax calculator (all rates editable)
--  * auction_codes                damage codes and auction grades
--  * requests                     Find a Vehicle, Sell Your Vehicle, auction
--                                 sheet translations and test drive bookings
--  * price_alerts                 email alerts for saved vehicles (double opt-in)
--  * storage bucket "requests"    PRIVATE photos sent with the forms
--  * vehicles.fuel_economy_kmpl   used by the fuel cost calculator
--  * settings keys: tax_calculator, tax_rates, fuel_prices, test_drive
--
--  Customer data (requests, price_alerts) is never readable by the public.
--  The website writes it on the server with the service role key after
--  checking the form, and only admins can read it.
-- =============================================================================

-- Stamps settings.<key>.updated_at whenever a table changes ("last updated").
create or replace function public.touch_setting()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.settings (key, value, updated_at)
  values (tg_argv[0], jsonb_build_object('updated_at', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Vehicles: fuel economy for the fuel cost calculator
-- ---------------------------------------------------------------------------
alter table public.vehicles
  add column fuel_economy_kmpl numeric(5, 1) check (fuel_economy_kmpl > 0 and fuel_economy_kmpl < 200);

-- ---------------------------------------------------------------------------
-- Import tax calculator
-- ---------------------------------------------------------------------------
--  A component is one line of the breakdown (Customs duty, Excise duty, VAT …).
--  kind:
--    percent   rate % of the base (minus the band's threshold)
--    per_unit  rate × engine cc (or motor kW for electric vehicles)
--    fixed     the band's fixed amount
--  base = CIF × (1 + cif_uplift_percent / 100) when base_cif,
--         plus the amounts of the components listed in base_components.
--  A component only applies when one of its bands matches the vehicle
--  (vehicle type, fuel, age and capacity). The first matching band is used.
create table public.tax_components (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique check (code ~ '^[a-z0-9_]+$'),
  name               jsonb not null check (public.is_localized(name)),
  description        jsonb not null default '{"en": ""}' check (public.is_localized(description)),
  kind               text not null check (kind in ('percent', 'per_unit', 'fixed')),
  base_cif           boolean not null default true,
  cif_uplift_percent numeric(6, 2) not null default 0,
  base_components    text[] not null default '{}',
  active             boolean not null default true,
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger tax_components_set_updated_at
  before update on public.tax_components
  for each row execute function public.set_updated_at();

create table public.tax_bands (
  id             uuid primary key default gen_random_uuid(),
  component_id   uuid not null references public.tax_components (id) on delete cascade,
  -- empty = every vehicle type / fuel
  vehicle_types  text[] not null default '{}',
  fuels          text[] not null default '{}',
  -- vehicle age in whole years (0 = less than 1 year); null = no limit
  age_min        int check (age_min >= 0),
  age_max        int check (age_max >= 0),
  -- engine cc, or motor kW for electric vehicles: more than "from", up to and including "to"
  capacity_from  numeric(10, 2),
  capacity_to    numeric(10, 2),
  rate           numeric(14, 4) not null default 0,
  fixed_amount   numeric(14, 2) not null default 0,
  -- percent: only the part of the base above this amount is taxed
  threshold      numeric(16, 2) not null default 0,
  -- the result is never less than this
  minimum        numeric(16, 2) not null default 0,
  sort_order     int not null default 0,
  created_at     timestamptz not null default now()
);
create index tax_bands_component_idx on public.tax_bands (component_id, sort_order);

create trigger tax_components_touch
  after insert or update or delete on public.tax_components
  for each statement execute function public.touch_setting('tax_rates');
create trigger tax_bands_touch
  after insert or update or delete on public.tax_bands
  for each statement execute function public.touch_setting('tax_rates');

-- ---------------------------------------------------------------------------
-- Auction sheet codes
-- ---------------------------------------------------------------------------
create table public.auction_codes (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('damage', 'grade', 'interior')),
  code        text not null check (length(trim(code)) between 1 and 12),
  meaning     jsonb not null check (public.is_localized(meaning)),
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  unique (kind, code)
);

-- ---------------------------------------------------------------------------
-- Customer requests (forms) and test drive bookings
-- ---------------------------------------------------------------------------
create table public.requests (
  id             uuid primary key default gen_random_uuid(),
  type           text not null check (type in ('find_vehicle', 'sell_vehicle', 'auction_translation', 'test_drive')),
  status         text not null default 'new' check (status in ('new', 'contacted', 'in_progress', 'done', 'rejected')),
  name           text not null check (length(trim(name)) between 1 and 120),
  phone          text not null check (length(phone) between 7 and 20),
  email          text check (email is null or length(email) <= 200),
  locale         text not null default 'en' check (locale in ('en', 'si', 'ta')),
  vehicle_id     uuid references public.vehicles (id) on delete set null,
  -- the form's other answers (brand, model, budget …)
  details        jsonb not null default '{}',
  -- paths in the private "requests" storage bucket
  photos         text[] not null default '{}',
  -- private notes, only seen by admins
  admin_notes    text not null default '',
  -- test drives only
  booking_date   date,
  booking_time   time,
  booking_status text check (booking_status in ('pending', 'confirmed', 'cancelled')),
  -- secret for the customer's status page (/test-drive/<token>)
  token          uuid not null default gen_random_uuid() unique,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (type <> 'test_drive' or (booking_date is not null and booking_time is not null and booking_status is not null))
);
create index requests_list_idx on public.requests (type, status, created_at desc);
create index requests_booking_idx on public.requests (booking_date, booking_time) where type = 'test_drive';
-- One booking per time slot
create unique index requests_slot_unique on public.requests (booking_date, booking_time)
  where type = 'test_drive' and booking_status in ('pending', 'confirmed');
create trigger requests_set_updated_at
  before update on public.requests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Price drop alerts (double opt-in: confirmed_at is set from the email link)
-- ---------------------------------------------------------------------------
create table public.price_alerts (
  id            uuid primary key default gen_random_uuid(),
  vehicle_id    uuid not null references public.vehicles (id) on delete cascade,
  email         text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  locale        text not null default 'en' check (locale in ('en', 'si', 'ta')),
  token         uuid not null default gen_random_uuid() unique,
  confirmed_at  timestamptz,
  created_at    timestamptz not null default now(),
  unique (vehicle_id, email)
);
create index price_alerts_vehicle_idx on public.price_alerts (vehicle_id) where confirmed_at is not null;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.tax_components enable row level security;
alter table public.tax_bands      enable row level security;
alter table public.auction_codes  enable row level security;
alter table public.requests       enable row level security;
alter table public.price_alerts   enable row level security;

-- Rates and codes are public information
create policy "tax_components: public read" on public.tax_components for select to anon, authenticated using (true);
create policy "tax_bands: public read"      on public.tax_bands      for select to anon, authenticated using (true);
create policy "auction_codes: public read"  on public.auction_codes  for select to anon, authenticated using (true);

create policy "tax_components: admins write" on public.tax_components for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "tax_bands: admins write" on public.tax_bands for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "auction_codes: admins write" on public.auction_codes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Customer data: admins only (the website inserts with the service role)
create policy "requests: admins read" on public.requests for select to authenticated
  using ((select public.is_admin()));
create policy "requests: admins update" on public.requests for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "requests: admins delete" on public.requests for delete to authenticated
  using ((select public.is_admin()));
create policy "price_alerts: admins read" on public.price_alerts for select to authenticated
  using ((select public.is_admin()));
create policy "price_alerts: admins delete" on public.price_alerts for delete to authenticated
  using ((select public.is_admin()));

grant select on public.tax_components, public.tax_bands, public.auction_codes to anon, authenticated;
grant insert, update, delete on public.tax_components, public.tax_bands, public.auction_codes to authenticated;
grant select, update, delete on public.requests to authenticated;
grant select, delete on public.price_alerts to authenticated;

-- ---------------------------------------------------------------------------
-- Private storage for photos sent with the forms. No public URL: admins see
-- them through short-lived signed links.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('requests', 'requests', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "requests bucket: admins read" on storage.objects for select to authenticated
  using (bucket_id = 'requests' and (select public.is_admin()));
create policy "requests bucket: admins delete" on storage.objects for delete to authenticated
  using (bucket_id = 'requests' and (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Starting data. TAX RATES ARE SAMPLES: check every rate against the latest
-- Sri Lanka Customs / Gazette notices before using the calculator.
-- ---------------------------------------------------------------------------
insert into public.settings (key, value) values
  ('tax_calculator', '{"jpyToLkr": 2.0, "effectiveFrom": "2026-12-01"}'),
  ('fuel_prices', '{"petrol92": 299, "petrol95": 361, "autoDiesel": 277, "superDiesel": 313}'),
  ('test_drive', '{"slotMinutes": 60, "daysAhead": 21, "hours": {"0": null, "1": ["09:00", "17:00"], "2": ["09:00", "17:00"], "3": ["09:00", "17:00"], "4": ["09:00", "17:00"], "5": ["09:00", "17:00"], "6": ["09:00", "13:00"]}, "blockedDates": []}')
on conflict (key) do nothing;

with c as (
  insert into public.tax_components (code, name, description, kind, base_cif, cif_uplift_percent, base_components, sort_order) values
    ('cid', '{"en": "Customs import duty", "si": "රේගු ආනයන බද්ද", "ta": "சுங்க இறக்குமதி வரி"}',
            '{"en": "A percentage of the CIF value.", "si": "CIF වටිනාකමේ ප්‍රතිශතයක්.", "ta": "CIF மதிப்பின் ஒரு சதவீதம்."}',
            'percent', true, 0, '{}', 1),
    ('surcharge', '{"en": "Surcharge", "si": "අමතර බද්ද", "ta": "மேலதிக வரி"}',
            '{"en": "A percentage of the customs import duty.", "si": "රේගු ආනයන බද්දේ ප්‍රතිශතයක්.", "ta": "சுங்க இறக்குமதி வரியின் ஒரு சதவீதம்."}',
            'percent', false, 0, '{cid}', 2),
    ('excise', '{"en": "Excise duty", "si": "සුරාබදු", "ta": "கலால் வரி"}',
            '{"en": "A rate per cc of engine capacity (per kW for electric vehicles).", "si": "එන්ජින් ධාරිතාවයේ cc එකකට (විදුලි වාහනවල kW එකකට) අනුපාතයක්.", "ta": "இயந்திரக் கொள்ளளவின் ஒவ்வொரு cc க்கும் (மின்சார வாகனங்களுக்கு kW க்கு) ஒரு விகிதம்."}',
            'per_unit', true, 0, '{}', 3),
    ('luxury', '{"en": "Luxury tax", "si": "සුඛෝපභෝගී බද්ද", "ta": "ஆடம்பர வரி"}',
            '{"en": "A percentage of the CIF value above a threshold.", "si": "සීමාවකට වඩා වැඩි CIF වටිනාකමේ ප්‍රතිශතයක්.", "ta": "ஒரு வரம்புக்கு மேலான CIF மதிப்பின் சதவீதம்."}',
            'percent', true, 0, '{}', 4),
    ('sscl', '{"en": "Social Security Contribution Levy (SSCL)", "si": "සමාජ ආරක්ෂණ දායක බද්ද (SSCL)", "ta": "சமூக பாதுகாப்பு பங்களிப்பு வரி (SSCL)"}',
            '{"en": "A percentage of CIF + 10% plus the duties above.", "si": "CIF + 10% සහ ඉහත බදු එකතුවේ ප්‍රතිශතයක්.", "ta": "CIF + 10% மற்றும் மேலே உள்ள வரிகளின் சதவீதம்."}',
            'percent', true, 10, '{cid,surcharge,excise,luxury}', 5),
    ('vat', '{"en": "VAT", "si": "VAT (එකතු කළ අගය මත බද්ද)", "ta": "VAT (பெறுமதி சேர் வரி)"}',
            '{"en": "A percentage of CIF + 10% plus all the duties above.", "si": "CIF + 10% සහ ඉහත සියලු බදු එකතුවේ ප්‍රතිශතයක්.", "ta": "CIF + 10% மற்றும் மேலே உள்ள அனைத்து வரிகளின் சதவீதம்."}',
            'percent', true, 10, '{cid,surcharge,excise,luxury,sscl}', 6)
  returning id, code
)
insert into public.tax_bands (component_id, fuels, capacity_from, capacity_to, rate, threshold, minimum, sort_order)
select c.id, b.fuels, b.cap_from, b.cap_to, b.rate, b.threshold, b.minimum, b.sort_order
from c
join (values
  ('cid',       '{}'::text[],          null::numeric, null::numeric, 20::numeric,  0::numeric, 0::numeric, 1),
  ('surcharge', '{}',                  null, null, 50,    0, 0, 1),
  -- Excise: petrol (per cc)
  ('excise', '{petrol}',               null, 1000, 2450,  0, 1992000, 1),
  ('excise', '{petrol}',               1000, 1300, 3850,  0, 0, 2),
  ('excise', '{petrol}',               1300, 1500, 4450,  0, 0, 3),
  ('excise', '{petrol}',               1500, 1600, 5150,  0, 0, 4),
  ('excise', '{petrol}',               1600, 1800, 6400,  0, 0, 5),
  ('excise', '{petrol}',               1800, 2000, 7700,  0, 0, 6),
  ('excise', '{petrol}',               2000, 2500, 8450,  0, 0, 7),
  ('excise', '{petrol}',               2500, 3000, 9650,  0, 0, 8),
  ('excise', '{petrol}',               3000, null, 12050, 0, 0, 9),
  -- Excise: hybrid (per cc)
  ('excise', '{hybrid}',               null, 1000, 1810,  0, 1992000, 10),
  ('excise', '{hybrid}',               1000, 1300, 2750,  0, 0, 11),
  ('excise', '{hybrid}',               1300, 1500, 3450,  0, 0, 12),
  ('excise', '{hybrid}',               1500, 1600, 4250,  0, 0, 13),
  ('excise', '{hybrid}',               1600, 1800, 5300,  0, 0, 14),
  ('excise', '{hybrid}',               1800, 2000, 6900,  0, 0, 15),
  ('excise', '{hybrid}',               2000, 2500, 7250,  0, 0, 16),
  ('excise', '{hybrid}',               2500, null, 8450,  0, 0, 17),
  -- Excise: diesel (per cc)
  ('excise', '{diesel}',               null, 1500, 5500,  0, 0, 18),
  ('excise', '{diesel}',               1500, 2000, 7700,  0, 0, 19),
  ('excise', '{diesel}',               2000, 2500, 9650,  0, 0, 20),
  ('excise', '{diesel}',               2500, null, 11000, 0, 0, 21),
  -- Excise: electric (per kW of motor power)
  ('excise', '{electric}',             null, 50,   18100, 0, 0, 22),
  ('excise', '{electric}',             50,   100,  24860, 0, 0, 23),
  ('excise', '{electric}',             100,  200,  36050, 0, 0, 24),
  ('excise', '{electric}',             200,  null, 96250, 0, 0, 25),
  -- Luxury tax: % of CIF above the threshold
  ('luxury', '{petrol}',               null, null, 100, 5000000, 0, 1),
  ('luxury', '{diesel}',               null, null, 120, 5000000, 0, 2),
  ('luxury', '{hybrid}',               null, null, 80,  5500000, 0, 3),
  ('luxury', '{electric}',             null, null, 60,  6000000, 0, 4),
  ('sscl',      '{}',                  null, null, 2.5, 0, 0, 1),
  ('vat',       '{}',                  null, null, 18,  0, 0, 1)
) as b(code, fuels, cap_from, cap_to, rate, threshold, minimum, sort_order) on b.code = c.code;

insert into public.auction_codes (kind, code, meaning, sort_order) values
  ('damage', 'A1', '{"en": "Small scratch", "si": "කුඩා සීරීමක්", "ta": "சிறிய கீறல்"}', 1),
  ('damage', 'A2', '{"en": "Scratch", "si": "සීරීමක්", "ta": "கீறல்"}', 2),
  ('damage', 'A3', '{"en": "Large scratch", "si": "විශාල සීරීමක්", "ta": "பெரிய கீறல்"}', 3),
  ('damage', 'U1', '{"en": "Small dent", "si": "කුඩා තැළීමක්", "ta": "சிறிய நெளிவு"}', 4),
  ('damage', 'U2', '{"en": "Dent", "si": "තැළීමක්", "ta": "நெளிவு"}', 5),
  ('damage', 'U3', '{"en": "Large dent", "si": "විශාල තැළීමක්", "ta": "பெரிய நெளிவு"}', 6),
  ('damage', 'B1', '{"en": "Small dent with a scratch (about the size of a thumb)", "si": "සීරීමක් සහිත කුඩා තැළීමක් (මාපටැඟිල්ලක් පමණ)", "ta": "கீறலுடன் சிறிய நெளிவு (கட்டைவிரல் அளவு)"}', 7),
  ('damage', 'B2', '{"en": "Dent with a scratch", "si": "සීරීමක් සහිත තැළීමක්", "ta": "கீறலுடன் நெளிவு"}', 8),
  ('damage', 'W1', '{"en": "Repair mark or wave, hardly noticeable", "si": "යන්තම් පෙනෙන අළුත්වැඩියා සලකුණක් හෝ රැල්ලක්", "ta": "அரிதாகத் தெரியும் பழுதுபார்த்த அடையாளம் அல்லது அலை"}', 9),
  ('damage', 'W2', '{"en": "Repair mark or wave", "si": "අළුත්වැඩියා සලකුණක් හෝ රැල්ලක්", "ta": "பழுதுபார்த்த அடையாளம் அல்லது அலை"}', 10),
  ('damage', 'W3', '{"en": "Obvious repair mark or wave (needs repainting)", "si": "පැහැදිලි අළුත්වැඩියා සලකුණක් (නැවත තීන්ත ආලේප කළ යුතුයි)", "ta": "தெளிவான பழுதுபார்த்த அடையாளம் (மீண்டும் பெயின்ட் தேவை)"}', 11),
  ('damage', 'S1', '{"en": "Rust", "si": "මලකඩ", "ta": "துரு"}', 12),
  ('damage', 'S2', '{"en": "Heavy rust", "si": "දැඩි මලකඩ", "ta": "கடுமையான துரு"}', 13),
  ('damage', 'C1', '{"en": "Corrosion", "si": "විඛාදනය", "ta": "அரிப்பு"}', 14),
  ('damage', 'C2', '{"en": "Heavy corrosion", "si": "දැඩි විඛාදනය", "ta": "கடுமையான அரிப்பு"}', 15),
  ('damage', 'Y1', '{"en": "Small crack or hole", "si": "කුඩා ඉරිතැලීමක් හෝ සිදුරක්", "ta": "சிறிய விரிசல் அல்லது துளை"}', 16),
  ('damage', 'Y2', '{"en": "Crack or hole", "si": "ඉරිතැලීමක් හෝ සිදුරක්", "ta": "விரிசல் அல்லது துளை"}', 17),
  ('damage', 'P',  '{"en": "Paint marks or a different colour paint", "si": "තීන්ත සලකුණු හෝ වෙනස් පැහැයක තීන්ත", "ta": "பெயின்ட் குறிகள் அல்லது வேறு நிற பெயின்ட்"}', 18),
  ('damage', 'H',  '{"en": "Faded paint", "si": "අවපැහැ වූ තීන්ත", "ta": "மங்கிய பெயின்ட்"}', 19),
  ('damage', 'G',  '{"en": "Stone chip in the glass", "si": "වීදුරුවේ ගල් වැදුණු සලකුණක්", "ta": "கண்ணாடியில் கல் பட்ட அடையாளம்"}', 20),
  ('damage', 'X',  '{"en": "Part needs replacing", "si": "කොටස මාරු කළ යුතුයි", "ta": "பாகம் மாற்றப்பட வேண்டும்"}', 21),
  ('damage', 'XX', '{"en": "Part has been replaced", "si": "කොටස මාරු කර ඇත", "ta": "பாகம் மாற்றப்பட்டுள்ளது"}', 22),
  ('grade', 'S',   '{"en": "New or almost new, very low mileage", "si": "අලුත් හෝ අලුත් තරම්, ඉතා අඩු ධාවන දුරක්", "ta": "புதியது அல்லது கிட்டத்தட்ட புதியது, மிகக் குறைந்த ஓட்டம்"}', 1),
  ('grade', '6',   '{"en": "Like new, very low mileage", "si": "අලුත් වගේ, ඉතා අඩු ධාවන දුරක්", "ta": "புதியது போல, மிகக் குறைந்த ஓட்டம்"}', 2),
  ('grade', '5',   '{"en": "Excellent condition, low mileage", "si": "විශිෂ්ට තත්ත්වය, අඩු ධාවන දුරක්", "ta": "மிகச் சிறந்த நிலை, குறைந்த ஓட்டம்"}', 3),
  ('grade', '4.5', '{"en": "Very good condition, only very small marks", "si": "ඉතා හොඳ තත්ත්වය, ඉතා කුඩා සලකුණු පමණයි", "ta": "மிக நல்ல நிலை, மிகச் சிறிய குறிகள் மட்டும்"}', 4),
  ('grade', '4',   '{"en": "Good condition, a few small scratches or dents", "si": "හොඳ තත්ත්වය, කුඩා සීරීම් හෝ තැළීම් කිහිපයක්", "ta": "நல்ல நிலை, சில சிறிய கீறல்கள் அல்லது நெளிவுகள்"}', 5),
  ('grade', '3.5', '{"en": "Fair condition, visible marks; some repairs needed", "si": "සාමාන්‍ය තත්ත්වය, පෙනෙන සලකුණු; අළුත්වැඩියා කිහිපයක් අවශ්‍යයි", "ta": "சராசரி நிலை, தெரியும் குறிகள்; சில பழுதுபார்ப்புகள் தேவை"}', 6),
  ('grade', '3',   '{"en": "Below average, many marks or repairs needed", "si": "සාමාන්‍යයට අඩු, සලකුණු හෝ අළුත්වැඩියා බොහොමයක්", "ta": "சராசரிக்குக் குறைவு, பல குறிகள் அல்லது பழுதுபார்ப்புகள்"}', 7),
  ('grade', 'R',   '{"en": "Repaired accident vehicle (frame or panel damage repaired)", "si": "අනතුරකින් පසු අළුත්වැඩියා කළ වාහනයකි (බඳ හෝ රාමුව අළුත්වැඩියා කර ඇත)", "ta": "விபத்துக்குப் பின் பழுதுபார்க்கப்பட்ட வாகனம் (சட்டகம் அல்லது பேனல் பழுதுபார்க்கப்பட்டது)"}', 8),
  ('grade', 'RA',  '{"en": "Minor accident damage repaired", "si": "සුළු අනතුරු හානියක් අළුත්වැඩියා කර ඇත", "ta": "சிறிய விபத்து சேதம் பழுதுபார்க்கப்பட்டது"}', 9),
  ('interior', 'A', '{"en": "Excellent, like new", "si": "විශිෂ්ටයි, අලුත් වගේ", "ta": "மிகச் சிறந்தது, புதியது போல"}', 1),
  ('interior', 'B', '{"en": "Good and clean, very little wear", "si": "හොඳයි, පිරිසිදුයි, ඉතා සුළු ගෙවීම්", "ta": "நல்லது, சுத்தமானது, மிகக் குறைந்த தேய்மானம்"}', 2),
  ('interior', 'C', '{"en": "Average, some wear or stains", "si": "සාමාන්‍යයි, ගෙවීම් හෝ පැල්ලම් කිහිපයක්", "ta": "சராசரி, சில தேய்மானம் அல்லது கறைகள்"}', 3),
  ('interior', 'D', '{"en": "Below average, worn or dirty", "si": "සාමාන්‍යයට අඩුයි, ගෙවී හෝ අපිරිසිදුයි", "ta": "சராசரிக்குக் குறைவு, தேய்ந்த அல்லது அழுக்கான"}', 4),
  ('interior', 'E', '{"en": "Poor, needs a lot of work", "si": "දුර්වලයි, බොහෝ වැඩ අවශ්‍යයි", "ta": "மோசமானது, நிறைய வேலை தேவை"}', 5);
