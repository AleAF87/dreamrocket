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
  archived boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.clients add column if not exists legacy_access_id integer;
alter table public.clients add column if not exists archived boolean not null default false;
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

-- Cada empresa é um negócio pertencente ao cliente. Credenciais, notas e
-- arquivos são vinculados a esse registro, não ao cadastro pessoal do cliente.
create table if not exists public.client_businesses (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  legal_name text not null default '',
  document text not null default '',
  contact text not null default '',
  archived boolean not null default false,
  registered_by_company_id text not null default 'dreamrocket',
  created_at timestamptz not null default now(),
  unique (client_id, name)
);
alter table public.client_businesses alter column client_id drop not null;
alter table public.client_businesses add column if not exists legal_name text not null default '';
alter table public.client_businesses add column if not exists document text not null default '';
alter table public.client_businesses add column if not exists contact text not null default '';
alter table public.client_businesses add column if not exists archived boolean not null default false;
-- Mantém a coluna disponível em instalações anteriores e garante o default para novos registros.
alter table public.client_businesses alter column archived set default false;
alter table public.client_businesses add column if not exists registered_by_company_id text;
update public.client_businesses set registered_by_company_id = 'dreamrocket' where registered_by_company_id is null;
-- Todos os negócios importados do Cadastro.accdb foram cadastrados por DreamRocket.
update public.client_businesses b set registered_by_company_id = 'dreamrocket'
from public.clients c where c.id = b.client_id and c.legacy_access_id is not null
  and b.registered_by_company_id <> 'dreamrocket';
alter table public.client_businesses alter column registered_by_company_id set default 'dreamrocket';
alter table public.client_businesses alter column registered_by_company_id set not null;
create table if not exists public.client_business_owners (
  business_id uuid not null references public.client_businesses(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  role text not null default 'Proprietário(a)',
  created_at timestamptz not null default now(),
  primary key (business_id, client_id)
);
alter table public.client_business_owners add column if not exists role text not null default 'Proprietário(a)';
insert into public.client_business_owners (business_id, client_id)
select id, client_id from public.client_businesses where client_id is not null
on conflict (business_id, client_id) do nothing;
alter table public.client_business_owners enable row level security;
grant select, insert, update, delete on public.client_business_owners to authenticated;
drop policy if exists "Approved users can manage client business owners" on public.client_business_owners;
create policy "Approved users can manage client business owners" on public.client_business_owners for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));
alter table public.client_businesses enable row level security;
grant select, insert, update, delete on public.client_businesses to authenticated;
drop policy if exists "Approved users can manage client businesses" on public.client_businesses;
create policy "Approved users can manage client businesses" on public.client_businesses for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));

create table if not exists public.client_business_profiles (
  business_id uuid primary key references public.client_businesses(id) on delete cascade,
  accounts jsonb not null default '{}'::jsonb,
  passwords jsonb not null default '{}'::jsonb,
  site text not null default '',
  platform text not null default '',
  other_accounts text not null default '',
  notes text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.client_business_profiles enable row level security;
grant select, insert, update, delete on public.client_business_profiles to authenticated;
drop policy if exists "Approved users can manage client business profiles" on public.client_business_profiles;
create policy "Approved users can manage client business profiles" on public.client_business_profiles for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.access_status = 'approved'));

-- Atualiza o cache do PostgREST para as tabelas e colunas recém-criadas.
notify pgrst, 'reload schema';

-- Migra a empresa e os dados antigos do cadastro para o perfil dessa empresa.
insert into public.client_businesses (client_id, name)
select c.id, trim(c.business) from public.clients c
where length(trim(coalesce(c.business, ''))) > 0
on conflict (client_id, name) do nothing;
insert into public.client_business_profiles (business_id, accounts, passwords, site, platform, other_accounts, notes)
select b.id, c.accounts, c.passwords, c.site, c.platform, c.other_accounts, c.notes
from public.client_businesses b join public.clients c on c.id = b.client_id and trim(c.business) = b.name
on conflict (business_id) do nothing;

-- Não manter uma segunda cópia global das credenciais e das notas migradas.
-- Observações agora são dados compartilhados do cliente. Preserve public.clients.notes;
-- somente os campos legados de contas/credenciais da empresa são limpos aqui.
update public.clients set accounts = '{}'::jsonb, passwords = '{}'::jsonb, site = '', platform = '', other_accounts = ''
where accounts <> '{}'::jsonb or passwords <> '{}'::jsonb or site <> '' or platform <> '' or other_accounts <> '';

create table if not exists public.client_files (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  client_business_id uuid references public.client_businesses(id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  uploaded_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.client_files add column if not exists client_business_id uuid references public.client_businesses(id) on delete cascade;
update public.client_files f set client_business_id = (
  select b.id from public.client_businesses b where b.client_id = f.client_id order by b.created_at, b.id limit 1
) where f.client_business_id is null;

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
