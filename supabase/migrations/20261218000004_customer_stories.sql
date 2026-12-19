-- ---------------------------------------------------------------------------
-- Happy customers: delivered customer stories
--
-- The public sees a story only when it is published AND the customer gave
-- permission to publish (both enforced here, not only in the website).
-- review: the customer's own words; review_lang says which language they used.
-- ---------------------------------------------------------------------------

create table public.customer_stories (
  id            uuid primary key default gen_random_uuid(),
  photo         text not null check (length(photo) > 0),
  first_name    text not null check (length(trim(first_name)) between 1 and 40),
  town          text not null default '' check (length(town) <= 60),
  vehicle       text not null default '' check (length(vehicle) <= 100),
  delivered_on  date not null default current_date,
  review        text not null check (length(trim(review)) between 1 and 600),
  review_lang   text not null default 'en' check (review_lang in ('en', 'si', 'ta')),
  rating        int  not null default 5 check (rating between 1 and 5),
  permission    boolean not null default false,
  published     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- A story can't be shown without the customer's permission
  constraint customer_stories_permission_to_publish check (not published or permission)
);

create index customer_stories_public_idx on public.customer_stories (published, permission, delivered_on desc);

create trigger customer_stories_set_updated_at
  before update on public.customer_stories
  for each row execute function public.set_updated_at();

alter table public.customer_stories enable row level security;

create policy "customer_stories: public reads published with permission"
  on public.customer_stories for select
  to anon, authenticated
  using ((published and permission) or (select public.is_admin()));

create policy "customer_stories: admins insert"
  on public.customer_stories for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "customer_stories: admins update"
  on public.customer_stories for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "customer_stories: admins delete"
  on public.customer_stories for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.customer_stories to anon, authenticated;
grant insert, update, delete on public.customer_stories to authenticated;
