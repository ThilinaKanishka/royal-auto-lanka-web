-- ============================================================================
--  Auto reels: background music the admin uploads (royalty-free files only).
--  The reel itself is made in the admin's browser; nothing is stored for it.
-- ============================================================================

-- Audio files. Public so the browser can fetch a track (with CORS) to mix it
-- into the video; only admins can upload, list or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'reel-music',
  'reel-music',
  true,
  20971520, -- 20 MB
  array[
    'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac',
    'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/webm', 'audio/flac'
  ]
)
on conflict (id) do nothing;

create policy "reel-music: admins upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'reel-music' and (select public.is_admin()));

create policy "reel-music: admins delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'reel-music' and (select public.is_admin()));

create policy "reel-music: admins read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'reel-music' and (select public.is_admin()));

-- One row per track, so it has a readable title.
create table public.reel_music (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  path text not null unique,
  created_at timestamptz not null default now()
);

alter table public.reel_music enable row level security;

create policy "reel_music: admins only"
  on public.reel_music for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
