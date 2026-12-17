-- Execute no SQL Editor do Supabase para preparar perfis e associação às empresas.
-- Autenticação e dados operacionais usam RLS; a chave service_role nunca deve ir ao browser.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  birth_date date,
  access_status text not null default 'pending' check (access_status in ('pending', 'approved', 'rejected')),
  access_level smallint not null default 20 check (access_level in (0, 10, 20)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists birth_date date;
alter table public.profiles add column if not exists access_status text not null default 'pending';
alter table public.profiles add column if not exists access_level smallint not null default 20;
alter table public.profiles drop constraint if exists profiles_access_status_check;
alter table public.profiles add constraint profiles_access_status_check check (access_status in ('pending', 'approved', 'rejected'));
alter table public.profiles drop constraint if exists profiles_access_level_check;
alter table public.profiles add constraint profiles_access_level_check check (access_level in (0, 10, 20));

create table if not exists public.companies (
  id text primary key check (id in ('bellagi', 'dreamrocket', 'geracao-3dmais')),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.company_members (
  company_id text not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.company_members enable row level security;

-- A permissão de leitura é restrita pelas políticas RLS definidas abaixo.
grant select on table public.profiles to authenticated;

drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Approved users can read own profile" on public.profiles;
drop policy if exists "Users can read own status" on public.profiles;
create policy "Users can read own status" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Members can read their companies" on public.companies;
create policy "Members can read their companies" on public.companies for select to authenticated using (
  exists (select 1 from public.company_members m where m.company_id = companies.id and m.user_id = (select auth.uid()))
);
drop policy if exists "Members can read own memberships" on public.company_members;
create policy "Members can read own memberships" on public.company_members for select to authenticated using (user_id = (select auth.uid()));

insert into public.companies (id, name) values
  ('bellagi', 'BellaGi Uniformes'),
  ('dreamrocket', 'DreamRocket Tech'),
  ('geracao-3dmais', 'Geração 3DMais')
on conflict (id) do update set name = excluded.name;

-- Solicitações recebem nível 20 e estado pendente definidos no banco.
create or replace function public.submit_access_request(requested_name text, requested_birth_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_uid uuid := (select auth.uid());
  current_email text := (select auth.jwt() ->> 'email');
begin
  if current_uid is null or current_email is null then
    raise exception 'Conecte sua conta Google para solicitar acesso.';
  end if;
  if length(trim(requested_name)) < 3 or requested_birth_date is null or requested_birth_date > current_date then
    raise exception 'Informe nome completo e uma data de nascimento válida.';
  end if;
  insert into public.profiles (id, full_name, birth_date, access_status, access_level)
  values (current_uid, trim(requested_name), requested_birth_date, 'pending', 20)
  on conflict (id) do nothing;
  if not found then
    raise exception 'Esta conta já possui cadastro. Entre em contato com o administrador.';
  end if;
end;
$$;

revoke all on function public.submit_access_request(text, date) from public;
grant execute on function public.submit_access_request(text, date) to authenticated;

-- Cada perfil e associação a empresa deve ser provisionado por um administrador confiável.
-- Não há policy pública de INSERT para memberships, evitando autoelevação de acesso.
