-- =============================================================================
--  Phase 5: lead tracking and vehicle views (for the dashboard and inbox).
-- =============================================================================
--  * leads           every WhatsApp click, call click and form submission
--                    (no personal data: only what was clicked, where, when)
--  * vehicle_views   one row per visitor per vehicle per day. The visitor is a
--                    one-way hash that changes every day, so people can't be
--                    followed from one day to the next.
--  Both are written by the website with the service role key and read only
--  by admins.
-- =============================================================================

create table public.leads (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('whatsapp', 'call', 'form')),
  -- where it came from: vehicle_page, floating_button, footer, find_vehicle …
  source      text not null default '' check (length(source) <= 60),
  vehicle_id  uuid references public.vehicles (id) on delete set null,
  page        text not null default '' check (length(page) <= 200),
  created_at  timestamptz not null default now()
);
create index leads_created_idx on public.leads (created_at desc);
create index leads_vehicle_idx on public.leads (vehicle_id) where vehicle_id is not null;

create table public.vehicle_views (
  vehicle_id  uuid not null references public.vehicles (id) on delete cascade,
  day         date not null,
  visitor     text not null check (length(visitor) <= 64),
  created_at  timestamptz not null default now(),
  primary key (vehicle_id, day, visitor)
);
create index vehicle_views_day_idx on public.vehicle_views (day);

alter table public.leads enable row level security;
alter table public.vehicle_views enable row level security;
create policy "leads: admins read" on public.leads for select to authenticated using ((select public.is_admin()));
create policy "vehicle_views: admins read" on public.vehicle_views for select to authenticated using ((select public.is_admin()));
grant select on public.leads, public.vehicle_views to authenticated;

-- ---------------------------------------------------------------------------
-- Summaries for the admin panel. SECURITY INVOKER: Row Level Security still
-- applies, so only admins get any rows.
-- ---------------------------------------------------------------------------

-- Views and inquiries per vehicle (all time, and the last 7 days)
create or replace function public.vehicle_stats()
returns table (vehicle_id uuid, views bigint, views_7d bigint, inquiries bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select v.id,
    coalesce(vv.total, 0),
    coalesce(vv.recent, 0),
    coalesce(l.total, 0)
  from public.vehicles v
  left join (
    select vehicle_id, count(*) as total, count(*) filter (where day > current_date - 7) as recent
    from public.vehicle_views group by vehicle_id
  ) vv on vv.vehicle_id = v.id
  left join (
    select vehicle_id, count(*) as total from public.leads where vehicle_id is not null group by vehicle_id
  ) l on l.vehicle_id = v.id;
$$;

-- Views and inquiries per day for the last `days` days (Sri Lanka dates)
create or replace function public.daily_activity(days int default 30)
returns table (day date, views bigint, inquiries bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with d as (
    select generate_series(
      (now() at time zone 'Asia/Colombo')::date - (days - 1),
      (now() at time zone 'Asia/Colombo')::date,
      interval '1 day'
    )::date as day
  )
  select d.day,
    (select count(*) from public.vehicle_views vv where vv.day = d.day),
    (select count(*) from public.leads l where (l.created_at at time zone 'Asia/Colombo')::date = d.day)
  from d
  order by d.day;
$$;

-- Most searched terms in a tool over the last `days` days
create or replace function public.top_searches(for_tool text, days int default 30, max_rows int default 8)
returns table (term text, searches bigint, matched bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select upper(term) as term, count(*), count(*) filter (where matched)
  from public.tool_searches
  where tool = for_tool and created_at > now() - make_interval(days => days)
  group by upper(term)
  order by count(*) desc, upper(term)
  limit max_rows;
$$;

revoke all on function public.vehicle_stats(), public.daily_activity(int), public.top_searches(text, int, int) from public, anon;
grant execute on function public.vehicle_stats(), public.daily_activity(int), public.top_searches(text, int, int) to authenticated;
