-- ---------------------------------------------------------------------------
-- "Royal Certified" inspection reports (one per vehicle in our inventory)
--
-- items:     { "<item key>": { "status": "pass" | "attention" | "fail" | null,
--                              "note": { "en": "", "si": "", "ta": "" },
--                              "photos": ["<public url>", ...] }, ... }
-- paint:     { "<panel key>": <microns> }            (optional readings)
-- tyres:     { "<position>": { "treadMm": 6.5, "year": 2023 } }
-- documents: { "registration": true, "owners": 1, "originalBook": true }
--
-- complete is worked out by the website when the admin saves: every item has
-- a result and the inspector name and date are filled in. A complete
-- inspection makes vehicles.certified true (kept in step by a trigger), which
-- shows the "Royal Certified" badge and the public report.
-- ---------------------------------------------------------------------------

alter table public.vehicles
  add column if not exists certified boolean not null default false;

create index if not exists vehicles_certified_idx on public.vehicles (certified) where certified;

create table public.vehicle_inspections (
  vehicle_id      uuid primary key references public.vehicles (id) on delete cascade,
  inspector_name  text not null default '' check (length(inspector_name) <= 80),
  inspected_on    date,
  items           jsonb not null default '{}' check (jsonb_typeof(items) = 'object'),
  paint           jsonb not null default '{}' check (jsonb_typeof(paint) = 'object'),
  tyres           jsonb not null default '{}' check (jsonb_typeof(tyres) = 'object'),
  documents       jsonb not null default '{}' check (jsonb_typeof(documents) = 'object'),
  complete        boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger vehicle_inspections_set_updated_at
  before update on public.vehicle_inspections
  for each row execute function public.set_updated_at();

-- Keep vehicles.certified in step with the inspection.
create or replace function public.vehicle_inspections_sync_certified()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.vehicles set certified = false where id = old.vehicle_id and certified;
    return old;
  end if;
  update public.vehicles set certified = new.complete
    where id = new.vehicle_id and certified is distinct from new.complete;
  return new;
end;
$$;

revoke all on function public.vehicle_inspections_sync_certified() from public;

create trigger vehicle_inspections_sync_certified
  after insert or update of complete or delete on public.vehicle_inspections
  for each row execute function public.vehicle_inspections_sync_certified();

alter table public.vehicle_inspections enable row level security;

-- The public sees complete reports of published vehicles; admins see everything.
create policy "vehicle_inspections: public reads complete"
  on public.vehicle_inspections for select
  to anon, authenticated
  using (
    (complete and exists (select 1 from public.vehicles v where v.id = vehicle_id and v.published))
    or (select public.is_admin())
  );

create policy "vehicle_inspections: admins insert"
  on public.vehicle_inspections for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "vehicle_inspections: admins update"
  on public.vehicle_inspections for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "vehicle_inspections: admins delete"
  on public.vehicle_inspections for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.vehicle_inspections to anon, authenticated;
grant insert, update, delete on public.vehicle_inspections to authenticated;
