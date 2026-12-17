-- Administração de acessos. Execute no SQL Editor após schema.sql.
-- Operações privilegiadas são verificadas no banco a cada chamada.
-- Alterações de perfil passam exclusivamente pelas funções autorizadas abaixo.
drop policy if exists "Users can update own profile" on public.profiles;
revoke insert, update, delete on public.profiles from anon, authenticated;
create or replace function public.admin_list_users()
returns table (id uuid, full_name text, birth_date date, email text, access_status text, access_level smallint, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_status = 'approved' and p.access_level <= 10) then
    raise exception 'Acesso administrativo não autorizado.' using errcode = '42501';
  end if;
  return query select p.id, p.full_name, p.birth_date, u.email::text, p.access_status, p.access_level, p.created_at
    from public.profiles p join auth.users u on u.id = p.id order by p.created_at desc;
end;
$$;

create or replace function public.admin_update_user(target_id uuid, new_name text, new_birth_date date, new_status text, new_level smallint)
returns void language plpgsql security definer set search_path = ''
as $$
declare actor_level smallint; target_level smallint;
begin
  select p.access_level into actor_level from public.profiles p where p.id = auth.uid() and p.access_status = 'approved' and p.access_level <= 10;
  if actor_level is null then raise exception 'Acesso administrativo não autorizado.' using errcode = '42501'; end if;
  select p.access_level into target_level from public.profiles p where p.id = target_id for update;
  if not found then raise exception 'Usuário não encontrado.'; end if;
  if new_name is null or length(trim(new_name)) < 3 or new_birth_date is null or new_birth_date > current_date then raise exception 'Informe nome e data de nascimento válidos.'; end if;
  if new_status is null or new_status not in ('pending','approved','rejected') or new_level is null or new_level not in (0,10,20) then raise exception 'Status ou nível inválido.'; end if;
  if actor_level > 0 and (target_level = 0 or new_level = 0) then raise exception 'Somente um superuser pode alterar ou atribuir o nível 0.' using errcode = '42501'; end if;
  if target_id = auth.uid() and (new_status <> 'approved' or new_level <> actor_level) then raise exception 'Você não pode alterar sua própria liberação ou nível.'; end if;
  update public.profiles set full_name = trim(new_name), birth_date = new_birth_date, access_status = new_status, access_level = new_level, updated_at = now() where profiles.id = target_id;
end;
$$;
revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_update_user(uuid, text, date, text, smallint) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_update_user(uuid, text, date, text, smallint) to authenticated;
