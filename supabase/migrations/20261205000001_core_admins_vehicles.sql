-- =============================================================================
--  Royal Auto Lanka — core schema: admins, vehicles, image storage
-- =============================================================================
--  Security model (Row Level Security):
--    * The public (anon role) can only READ published content.
--    * Only users listed in public.admins can create, edit and delete.
--    * Nobody can add themselves to public.admins through the API: admins are
--      added with SQL in the Supabase dashboard (see README).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

-- Keeps an updated_at column current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- A text value in three languages: {"en": "...", "si": "...", "ta": "..."}.
-- si / ta may be empty; the website falls back to English.
create or replace function public.is_localized(value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(value) = 'object'
    and (value ? 'en')
    and not exists (
      select 1 from jsonb_object_keys(value) k where k not in ('en', 'si', 'ta')
    );
$$;

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------

create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- An admin may see their own row (used to check access after login).
create policy "admins: read own row"
  on public.admins for select
  to authenticated
  using (user_id = (select auth.uid()));

-- No insert / update / delete policies: only the dashboard SQL editor
-- (which bypasses RLS) can change who is an admin.

-- True when the logged-in user is an admin. SECURITY DEFINER so it can read
-- public.admins regardless of the caller's own policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Vehicles
-- ---------------------------------------------------------------------------

create table public.vehicles (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique
                    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  brand             text not null check (length(trim(brand)) > 0),
  model             text not null check (length(trim(model)) > 0),
  manufacture_year  int  not null check (manufacture_year between 1950 and 2100),
  -- null = not registered yet
  registration_year int check (registration_year between 1950 and 2100),
  mileage_km        int  not null default 0 check (mileage_km >= 0),
  -- null for electric vehicles
  engine_cc         int check (engine_cc > 0),
  fuel              text not null check (fuel in ('petrol', 'diesel', 'hybrid', 'electric')),
  transmission      text not null check (transmission in ('automatic', 'manual')),
  colour            jsonb not null default '{"en": ""}' check (public.is_localized(colour)),
  owners            int  not null default 1 check (owners >= 0),
  -- LKR
  price             bigint not null check (price >= 0),
  negotiable        boolean not null default true,
  sold              boolean not null default false,
  sold_at           timestamptz,
  featured          boolean not null default false,
  -- false = hidden from the public website (draft)
  published         boolean not null default true,
  -- the date the vehicle arrived; newest first in "Latest arrivals"
  added_date        date not null default current_date,
  -- public image URLs; the first one is the cover photo
  images            text[] not null default '{}',
  condition_notes   jsonb not null default '{"en": ""}' check (public.is_localized(condition_notes)),
  description       jsonb not null default '{"en": ""}' check (public.is_localized(description)),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index vehicles_listing_idx on public.vehicles (published, sold, added_date desc);
create index vehicles_featured_idx on public.vehicles (featured) where featured;

create trigger vehicles_set_updated_at
  before update on public.vehicles
  for each row execute function public.set_updated_at();

-- Fill / clear sold_at automatically when "sold" changes.
create or replace function public.vehicles_track_sold()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sold and (tg_op = 'INSERT' or not old.sold) then
    new.sold_at = coalesce(new.sold_at, now());
  elsif not new.sold then
    new.sold_at = null;
  end if;
  return new;
end;
$$;

create trigger vehicles_track_sold
  before insert or update of sold on public.vehicles
  for each row execute function public.vehicles_track_sold();

alter table public.vehicles enable row level security;

create policy "vehicles: public reads published"
  on public.vehicles for select
  to anon, authenticated
  using (published or (select public.is_admin()));

create policy "vehicles: admins insert"
  on public.vehicles for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "vehicles: admins update"
  on public.vehicles for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "vehicles: admins delete"
  on public.vehicles for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.vehicles to anon, authenticated;
grant insert, update, delete on public.vehicles to authenticated;
grant select on public.admins to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: one public bucket for website images (vehicles, articles, ...)
-- Anyone can view the files; only admins can upload, replace or delete.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
)
on conflict (id) do nothing;

create policy "media: admins upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admins update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "media: admins delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

-- Needed by the storage API to list / overwrite files (public download of
-- files in a public bucket does not need a policy).
create policy "media: admins read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
