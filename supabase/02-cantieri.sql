begin;

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  address text not null default '' check (char_length(address) <= 200),
  unique (owner_id, id),
  unique (owner_id, name)
);

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  unique (owner_id, id),
  unique (owner_id, name)
);

create table if not exists public.site_companies (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  site_id uuid not null,
  company_id uuid not null,
  primary key (owner_id, site_id, company_id),
  foreign key (owner_id, site_id) references public.sites(owner_id, id) on delete cascade,
  foreign key (owner_id, company_id) references public.companies(owner_id, id) on delete cascade
);

alter table public.documents
  add column if not exists company_id uuid,
  add column if not exists site_id uuid,
  add column if not exists notes text not null default '',
  add column if not exists attachment text,
  add column if not exists attachment_name text;

insert into public.companies (owner_id, name)
select distinct owner_id, btrim(company) from public.documents where company_id is null
on conflict (owner_id, name) do nothing;

update public.documents as doc
set company_id = co.id
from public.companies as co
where doc.company_id is null and doc.owner_id = co.owner_id and btrim(doc.company) = co.name;

alter table public.documents alter column company_id set not null;

alter table public.documents
  drop constraint if exists documents_company_fk,
  drop constraint if exists documents_site_company_fk,
  drop constraint if exists documents_review_check,
  drop constraint if exists documents_notes_check,
  drop constraint if exists documents_attachment_check;

alter table public.documents
  add constraint documents_company_fk
    foreign key (owner_id, company_id) references public.companies(owner_id, id),
  add constraint documents_site_company_fk
    foreign key (owner_id, site_id, company_id)
    references public.site_companies(owner_id, site_id, company_id),
  add constraint documents_review_check check (review in ('missing', 'pending', 'reviewed', 'integrate')),
  add constraint documents_notes_check check (char_length(notes) <= 2000),
  add constraint documents_attachment_check check (
    (attachment is null and attachment_name is null)
    or (attachment is not null and attachment_name is not null
      and attachment ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.]pdf$'
      and char_length(attachment_name) between 1 and 255)
  );

create index if not exists documents_scope_idx on public.documents (owner_id, company_id, site_id);

do $$
declare table_name text;
begin
  foreach table_name in array array['sites', 'companies', 'site_companies'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
    execute format('grant select on public.%I to authenticated', table_name);
    execute format('drop policy if exists read_own on public.%I', table_name);
    execute format('drop policy if exists add_own on public.%I', table_name);
    execute format('create policy read_own on public.%I for select to authenticated using ((select auth.uid()) = owner_id)', table_name);
    execute format('create policy add_own on public.%I for insert to authenticated with check ((select auth.uid()) = owner_id)', table_name);
  end loop;
end $$;

grant insert (name, address) on public.sites to authenticated;
grant insert (name) on public.companies to authenticated;
grant insert (site_id, company_id) on public.site_companies to authenticated;
grant insert (company_id, site_id, notes, attachment, attachment_name),
      update (company_id, site_id, notes, attachment, attachment_name)
  on public.documents to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cantiere-pdf', 'cantiere-pdf', false, 10485760, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf'];

drop policy if exists cantiere_pdf_read on storage.objects;
create policy cantiere_pdf_read on storage.objects for select to authenticated
  using (bucket_id = 'cantiere-pdf' and split_part(name, '/', 1) = (select auth.uid())::text);
drop policy if exists cantiere_pdf_insert on storage.objects;
create policy cantiere_pdf_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'cantiere-pdf'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.]pdf$');
drop policy if exists cantiere_pdf_delete on storage.objects;
create policy cantiere_pdf_delete on storage.objects for delete to authenticated
  using (bucket_id = 'cantiere-pdf' and split_part(name, '/', 1) = (select auth.uid())::text);

commit;
