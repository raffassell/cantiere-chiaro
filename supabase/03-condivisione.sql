begin;

create table if not exists public.site_members (
  owner_id uuid not null default auth.uid(),
  site_id uuid not null,
  email text not null check (email = lower(btrim(email)) and char_length(email) between 3 and 254),
  role text not null check (role in ('collaborator', 'supplier')),
  company_id uuid,
  primary key (owner_id, site_id, email),
  foreign key (owner_id, site_id) references public.sites(owner_id, id) on delete cascade,
  foreign key (owner_id, site_id, company_id) references public.site_companies(owner_id, site_id, company_id) on delete cascade,
  check ((role = 'supplier') = (company_id is not null))
);

create index if not exists site_members_email_idx on public.site_members(email, site_id);
alter table public.site_members enable row level security;
revoke all on public.site_members from public, anon, authenticated;
grant select on public.site_members to authenticated;
grant insert (site_id, email, role, company_id),
      update (site_id, email, role, company_id) on public.site_members to authenticated;
grant delete on public.site_members to authenticated;

drop policy if exists members_owner on public.site_members;
create policy members_owner on public.site_members for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists members_invited on public.site_members;
create policy members_invited on public.site_members for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));

create or replace function public.cantiere_member(grant_owner uuid, grant_site uuid, grant_company uuid, required_role text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.site_members as member
    where member.owner_id = grant_owner and member.site_id = grant_site
      and member.email = lower(auth.jwt() ->> 'email')
      and (required_role is null or member.role = required_role)
      and (grant_company is null or member.role = 'collaborator' or member.company_id = grant_company)
  );
$$;
revoke all on function public.cantiere_member(uuid, uuid, uuid, text) from public;
grant execute on function public.cantiere_member(uuid, uuid, uuid, text) to authenticated;

drop policy if exists sites_member_read on public.sites;
create policy sites_member_read on public.sites for select to authenticated
  using (public.cantiere_member(owner_id, id, null, null));
drop policy if exists site_companies_member_read on public.site_companies;
create policy site_companies_member_read on public.site_companies for select to authenticated
  using (public.cantiere_member(owner_id, site_id, company_id, null));
drop policy if exists companies_member_read on public.companies;
create policy companies_member_read on public.companies for select to authenticated
  using (exists (
    select 1 from public.site_companies as link
    where link.owner_id = companies.owner_id and link.company_id = companies.id
      and public.cantiere_member(link.owner_id, link.site_id, link.company_id, null)
  ));

drop policy if exists documents_read_shared on public.documents;
create policy documents_read_shared on public.documents for select to authenticated
  using (public.cantiere_member(owner_id, site_id, company_id, null));
drop policy if exists documents_add_shared on public.documents;
create policy documents_add_shared on public.documents for insert to authenticated
  with check (public.cantiere_member(owner_id, site_id, company_id, 'collaborator'));
drop policy if exists documents_update_shared on public.documents;
create policy documents_update_shared on public.documents for update to authenticated
  using (public.cantiere_member(owner_id, site_id, company_id, 'collaborator'))
  with check (public.cantiere_member(owner_id, site_id, company_id, 'collaborator'));

grant insert (owner_id) on public.documents to authenticated;
revoke update (company_id, site_id, company) on public.documents from authenticated;

alter table public.documents drop constraint if exists documents_attachment_check;
alter table public.documents add constraint documents_attachment_check check (
  (attachment is null and attachment_name is null)
  or (attachment is not null and attachment_name is not null
    and attachment ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.]pdf$'
    and char_length(attachment_name) between 1 and 255)
);

create index if not exists documents_attachment_idx on public.documents (attachment) where attachment is not null;

create or replace function public.cantiere_verify_attachment()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.attachment is not distinct from old.attachment then
      return new;
    end if;
  end if;
  if new.attachment is not null and split_part(new.attachment, '/', 1) <> coalesce(auth.uid()::text, '') then
    raise exception 'Percorso allegato non autorizzato' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists cantiere_verify_attachment on public.documents;
create trigger cantiere_verify_attachment before insert or update on public.documents
  for each row execute function public.cantiere_verify_attachment();

drop policy if exists cantiere_pdf_shared_read on storage.objects;
create policy cantiere_pdf_shared_read on storage.objects for select to authenticated
  using (bucket_id = 'cantiere-pdf' and exists (
    select 1 from public.documents as doc where doc.attachment = storage.objects.name
  ));

create or replace function public.submit_cantiere_pdf(document_id uuid, pdf_path text, pdf_name text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if pdf_path is null or pdf_name is null or auth.uid() is null
    or split_part(pdf_path, '/', 1) <> auth.uid()::text then
    raise exception 'Allegato non valido' using errcode = '42501';
  end if;
  update public.documents as doc
  set attachment = pdf_path, attachment_name = pdf_name, review = 'pending'
  where doc.id = document_id and public.cantiere_member(doc.owner_id, doc.site_id, doc.company_id, 'supplier');
  if not found then
    raise exception 'Voce non accessibile' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.submit_cantiere_pdf(uuid, text, text) from public;
grant execute on function public.submit_cantiere_pdf(uuid, text, text) to authenticated;

commit;
