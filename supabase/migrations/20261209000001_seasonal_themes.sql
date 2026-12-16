-- =============================================================================
--  Seasonal themes (Christmas, Sinhala and Tamil New Year, Vesak, Poson, ...)
--  Managed in the admin panel at /admin/themes.
--
--  A theme is shown on the website when it is switched on AND today (Sri Lanka
--  time) is between its start and end dates. With repeat_yearly the same days
--  are used every year (the year in the dates is ignored). If two themes
--  overlap, the one with the latest start date wins (see lib/themes.ts).
-- =============================================================================

create table public.seasonal_themes (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) between 1 and 80),
  -- which animation set to use; also the asset folder /public/themes/<kind>/
  kind          text not null check (kind in ('christmas', 'avurudu', 'vesak', 'poson', 'banner')),
  enabled       boolean not null default false,
  start_date    date not null,
  end_date      date not null,
  repeat_yearly boolean not null default false,
  banner_text   jsonb not null default '{"en": ""}' check (public.is_localized(banner_text)),
  banner_link   text check (banner_link is null or banner_link ~ '^(/|https://)'),
  placement     text not null default 'all' check (placement in ('home', 'all')),
  intensity     text not null default 'medium' check (intensity in ('low', 'medium', 'high')),
  -- per-kind details: {"nakath": [...]} for avurudu, {"dansala": {...}} for poson
  extras        jsonb not null default '{}' check (jsonb_typeof(extras) = 'object'),
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint seasonal_themes_dates check (end_date >= start_date),
  -- a yearly theme can last at most a year
  constraint seasonal_themes_length check (end_date - start_date < 366)
);

create trigger seasonal_themes_set_updated_at
  before update on public.seasonal_themes
  for each row execute function public.set_updated_at();

alter table public.seasonal_themes enable row level security;
-- The public only sees switched-on themes; admins see all (for preview).
create policy "seasonal_themes: public read" on public.seasonal_themes for select to anon, authenticated
  using (enabled or (select public.is_admin()));
create policy "seasonal_themes: admins write" on public.seasonal_themes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.seasonal_themes to anon, authenticated;
grant insert, update, delete on public.seasonal_themes to authenticated;

-- ---------------------------------------------------------------------------
-- The four starting themes. Christmas and New Year repeat every year.
-- Vesak and Poson follow the full moon, so their dates must be checked every
-- year (the dashboard reminds you). 2026's Vesak and Poson had already passed
-- when this was written, so they start with the 2027 full moon weeks
-- (Vesak poya 20 May 2027, Poson full moon around 18 June 2027).
-- ---------------------------------------------------------------------------
insert into public.seasonal_themes
  (name, kind, enabled, start_date, end_date, repeat_yearly, banner_text, placement, intensity, extras, sort_order)
values
  ('Christmas', 'christmas', true, '2026-12-15', '2027-01-02', true,
   '{"en": "Merry Christmas and a Happy New Year from Royal Auto Lanka!", "si": "රෝයල් ඔටෝ ලංකා වෙතින් සුබ නත්තලක් සහ සුබ නව වසරක් වේවා!", "ta": "ரோயல் ஆட்டோ லங்காவின் இனிய கிறிஸ்துமஸ் மற்றும் புத்தாண்டு நல்வாழ்த்துகள்!"}',
   'all', 'medium', '{}', 1),
  ('Sinhala and Tamil New Year', 'avurudu', true, '2027-04-08', '2027-04-20', true,
   '{"en": "Happy Sinhala and Tamil New Year!", "si": "සුබ අලුත් අවුරුද්දක් වේවා!", "ta": "இனிய சித்திரைப் புத்தாண்டு நல்வாழ்த்துகள்!"}',
   'all', 'medium', '{"nakath": []}', 2),
  ('Vesak', 'vesak', true, '2027-05-17', '2027-05-23', false,
   '{"en": "Wishing you a peaceful and blessed Vesak", "si": "සැමට සාමය පිරි සුබ වෙසක් මංගල්‍යයක් වේවා!", "ta": "அனைவருக்கும் இனிய வெசாக் நல்வாழ்த்துகள்!"}',
   'all', 'low', '{}', 3),
  ('Poson', 'poson', true, '2027-06-15', '2027-06-21', false,
   '{"en": "Wishing you a peaceful Poson", "si": "සැමට සුබ පොසොන් මංගල්‍යයක් වේවා!", "ta": "அனைவருக்கும் இனிய பொசொன் நல்வாழ்த்துகள்!"}',
   'all', 'low', '{"dansala": null}', 4);
