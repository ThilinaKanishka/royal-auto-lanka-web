-- =============================================================================
--  New Year theme (1 January): fireworks, confetti, the new year in gold and a
--  countdown to midnight (Sri Lanka time) in the banner on 31 December.
--  Shown 31 December to 3 January, every year.
-- =============================================================================
alter table public.seasonal_themes drop constraint if exists seasonal_themes_kind_check;
alter table public.seasonal_themes add constraint seasonal_themes_kind_check
  check (kind in ('christmas', 'newyear', 'avurudu', 'vesak', 'poson', 'banner'));

insert into public.seasonal_themes
  (name, kind, enabled, start_date, end_date, repeat_yearly, banner_text, placement, intensity, extras, sort_order)
select 'New Year', 'newyear', true, '2026-12-31', '2027-01-03', true,
       '{"en": "Happy New Year!", "si": "සුබ නව වසරක් වේවා!", "ta": "இனிய புத்தாண்டு வாழ்த்துக்கள்!"}',
       'all', 'medium', '{}', 2
 where not exists (select 1 from public.seasonal_themes where kind = 'newyear');
