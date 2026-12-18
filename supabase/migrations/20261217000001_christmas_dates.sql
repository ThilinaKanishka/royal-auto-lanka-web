-- Christmas now runs 15 to 30 December every year (the New Year theme takes
-- over on 31 December). Changes the Christmas theme that still ends on the old
-- default of 2 January.
update public.seasonal_themes
   set start_date = '2026-12-15', end_date = '2026-12-30'
 where kind = 'christmas'
   and repeat_yearly
   and to_char(end_date, 'MM-DD') = '01-02';
