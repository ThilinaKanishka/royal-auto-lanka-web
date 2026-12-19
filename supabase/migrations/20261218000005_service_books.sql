-- ---------------------------------------------------------------------------
-- Digital service book and reminders for our buyers
--
-- Only admins can read or write these tables. The buyer's page
-- (/service-book/<token>) is read on the server with the service role key,
-- found by its long secret token; nothing here is open to the public API.
-- ---------------------------------------------------------------------------

create table public.service_books (
  id                 uuid primary key default gen_random_uuid(),
  -- long random secret in the buyer's private link
  token              text not null unique check (length(token) >= 24),
  vehicle_id         uuid references public.vehicles (id) on delete set null,
  -- a copy of the vehicle's details, so the book still works if the listing is deleted
  vehicle_name       text not null check (length(trim(vehicle_name)) > 0),
  vehicle_year       int,
  vehicle_image      text,
  buyer_name         text not null check (length(trim(buyer_name)) between 1 and 80),
  buyer_phone        text not null check (length(trim(buyer_phone)) between 6 and 30),
  buyer_email        text check (buyer_email is null or buyer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- language of reminders and of the WhatsApp message
  language           text not null default 'en' check (language in ('en', 'si', 'ta')),
  sale_date          date not null,
  licence_expiry     date,
  insurance_expiry   date,
  next_service_date  date,
  next_service_km    int check (next_service_km >= 0),
  reminders_enabled  boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index service_books_vehicle_idx on public.service_books (vehicle_id);

create trigger service_books_set_updated_at
  before update on public.service_books
  for each row execute function public.set_updated_at();

create table public.service_records (
  id            uuid primary key default gen_random_uuid(),
  book_id       uuid not null references public.service_books (id) on delete cascade,
  service_date  date not null,
  km            int check (km >= 0),
  work_done     text not null check (length(trim(work_done)) between 1 and 1000),
  cost          numeric(12, 2) check (cost >= 0),
  garage        text not null default '' check (length(garage) <= 100),
  created_at    timestamptz not null default now()
);

create index service_records_book_idx on public.service_records (book_id, service_date desc);

-- One row per reminder (book + kind + due date), so a new date gets a new reminder
create table public.service_reminders_sent (
  book_id           uuid not null references public.service_books (id) on delete cascade,
  kind              text not null check (kind in ('licence', 'insurance', 'service')),
  due_date          date not null,
  emailed_at        timestamptz,
  whatsapp_sent_at  timestamptz,
  primary key (book_id, kind, due_date)
);

alter table public.service_books enable row level security;
alter table public.service_records enable row level security;
alter table public.service_reminders_sent enable row level security;

create policy "service_books: admins" on public.service_books for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "service_records: admins" on public.service_records for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "service_reminders_sent: admins" on public.service_reminders_sent for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select, insert, update, delete on public.service_books to authenticated;
grant select, insert, update, delete on public.service_records to authenticated;
grant select, insert, update, delete on public.service_reminders_sent to authenticated;
