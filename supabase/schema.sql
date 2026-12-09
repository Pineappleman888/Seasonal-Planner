-- ============================================================================
-- WagnerWay Seasonal Planner — Supabase Schema, RLS, Realtime & Storage Setup
-- ============================================================================

-- 1. Main table storing seasonal items, checklists, and yearly completion/memory logs
create table if not exists public.season_items (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  month smallint not null check (month >= 0 and month <= 11),
  category text not null,
  title text not null,
  price text default '',
  summary text default '',
  website text default '',
  maps_url text default '',
  event_date text default '',
  event_time text default '',
  prep_ahead_note text default '',
  checklist jsonb not null default '[]'::jsonb,
  cover_file_id text,
  pdf_file_id text,
  pdf_file_name text default '',
  completions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists season_items_user_month_idx
  on public.season_items (user_id, month);

-- 2. Explicit grants & Row Level Security (only signed-in family account)
revoke all on public.season_items from anon;
grant select, insert, update, delete on public.season_items to authenticated;

alter table public.season_items enable row level security;

drop policy if exists "Family members manage own season items" on public.season_items;
drop policy if exists "season_items_select_own" on public.season_items;
drop policy if exists "season_items_insert_own" on public.season_items;
drop policy if exists "season_items_update_own" on public.season_items;
drop policy if exists "season_items_delete_own" on public.season_items;

create policy "season_items_select_own"
  on public.season_items
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "season_items_insert_own"
  on public.season_items
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "season_items_update_own"
  on public.season_items
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "season_items_delete_own"
  on public.season_items
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Enable live Realtime updates between phones
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'season_items'
  ) then
    alter publication supabase_realtime add table public.season_items;
  end if;
end $$;

-- 4. Private Storage bucket for compressed photos and recipe PDFs
insert into storage.buckets (id, name, public)
values ('season-files', 'season-files', false)
on conflict (id) do nothing;

drop policy if exists "Family storage read" on storage.objects;
drop policy if exists "Family storage insert" on storage.objects;
drop policy if exists "Family storage update" on storage.objects;
drop policy if exists "Family storage delete" on storage.objects;

create policy "Family storage read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'season-files'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

create policy "Family storage insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'season-files'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

create policy "Family storage update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'season-files'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'season-files'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

create policy "Family storage delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'season-files'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );
