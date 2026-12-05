begin;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  company text not null check (char_length(btrim(company)) between 1 and 120),
  category text not null check (category in ('Impresa', 'Personale', 'Macchinari', 'POS')),
  expiry date,
  review text not null check (review in ('pending', 'reviewed')),
  created_at timestamptz not null default now()
);

create index if not exists documents_owner_created_idx
  on public.documents (owner_id, created_at, id);

alter table public.documents enable row level security;

revoke all on public.documents from public, anon, authenticated;
grant select on public.documents to authenticated;
grant insert (title, company, category, expiry, review),
      update (title, company, category, expiry, review)
  on public.documents to authenticated;

drop policy if exists documents_read_own on public.documents;
create policy documents_read_own on public.documents for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists documents_insert_own on public.documents;
create policy documents_insert_own on public.documents for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists documents_update_own on public.documents;
create policy documents_update_own on public.documents for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

commit;
