-- DreamRocket: clientes compartilhados e arquivos privados.
-- Execute este arquivo inteiro no SQL Editor do Supabase antes de usar Clientes.

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  business text not null default '',
  document text not null default '',
  phone text not null default '',
  email text not null default '',
  accounts jsonb not null default '{}'::jsonb,
  passwords jsonb not null default '{}'::jsonb,
  site text not null default '',
  platform text not null default '',
  other_accounts text not null default '',
  notes text not null default '',
  legacy_access_id integer unique,
  linked_company_ids text[] not null default '{}',
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.clients add column if not exists legacy_access_id integer;
-- A unique index without a partial predicate is required for
-- INSERT ... ON CONFLICT (legacy_access_id) in the Access import SQL.
drop index if exists public.clients_legacy_access_id_idx;
create unique index clients_legacy_access_id_idx on public.clients (legacy_access_id);

create index if not exists clients_name_idx on public.clients (lower(name));
create index if not exists clients_document_idx on public.clients (document);
alter table public.clients enable row level security;
grant select, insert, update, delete on public.clients to authenticated;

drop policy if exists "Approved users can read clients" on public.clients;
create policy "Approved users can read clients" on public.clients for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can create clients" on public.clients;
create policy "Approved users can create clients" on public.clients for insert to authenticated
  with check (created_by = (select auth.uid()) and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can update clients" on public.clients;
create policy "Approved users can update clients" on public.clients for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can delete clients" on public.clients;
create policy "Approved users can delete clients" on public.clients for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));

create table if not exists public.client_files (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  uploaded_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists client_files_client_idx on public.client_files (client_id, created_at desc);
alter table public.client_files enable row level security;
grant select, insert, update, delete on public.client_files to authenticated;
drop policy if exists "Approved users can read client files" on public.client_files;
create policy "Approved users can read client files" on public.client_files for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can create client files" on public.client_files;
create policy "Approved users can create client files" on public.client_files for insert to authenticated
  with check (uploaded_by = (select auth.uid()) and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can update client files" on public.client_files;
create policy "Approved users can update client files" on public.client_files for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can delete client files" on public.client_files;
create policy "Approved users can delete client files" on public.client_files for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('client-files', 'client-files', false, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Approved users can read client file objects" on storage.objects;
create policy "Approved users can read client file objects" on storage.objects for select to authenticated
  using (bucket_id = 'client-files' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can upload client file objects" on storage.objects;
create policy "Approved users can upload client file objects" on storage.objects for insert to authenticated
  with check (bucket_id = 'client-files' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can update client file objects" on storage.objects;
create policy "Approved users can update client file objects" on storage.objects for update to authenticated
  using (bucket_id = 'client-files' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'))
  with check (bucket_id = 'client-files' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
drop policy if exists "Approved users can delete client file objects" on storage.objects;
create policy "Approved users can delete client file objects" on storage.objects for delete to authenticated
  using (bucket_id = 'client-files' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
