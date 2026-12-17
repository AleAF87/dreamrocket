-- Agenda única entre empresas. Execute no SQL Editor após schema.sql.
create table if not exists public.calendar_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  fallback_timezone text not null check (length(fallback_timezone) between 1 and 100)
);
alter table public.calendar_preferences enable row level security;
grant select, insert, update on public.calendar_preferences to authenticated;
drop policy if exists "Users manage their calendar preferences" on public.calendar_preferences;
create policy "Users manage their calendar preferences" on public.calendar_preferences for all to authenticated
  using (user_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_status = 'approved'))
  with check (user_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_status = 'approved'));

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  owner_name text not null,
  title text not null check (length(trim(title)) between 1 and 200),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  timezone text not null,
  recurring boolean not null default false,
  shared boolean not null default false,
  until_date date,
  created_at timestamptz not null default now()
);
create table if not exists public.calendar_completions (
  event_id uuid not null references public.calendar_events(id) on delete cascade,
  occurrence_date date not null,
  completed_at timestamptz not null default now(),
  primary key (event_id, occurrence_date)
);
create table if not exists public.calendar_occurrence_overrides (
  event_id uuid not null references public.calendar_events(id) on delete cascade,
  occurrence_date date not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  primary key (event_id, occurrence_date)
);
alter table public.calendar_events enable row level security;
alter table public.calendar_completions enable row level security;
alter table public.calendar_occurrence_overrides enable row level security;
grant select, insert, update, delete on public.calendar_events to authenticated;
grant select, insert, delete on public.calendar_completions to authenticated;
grant select, insert, update, delete on public.calendar_occurrence_overrides to authenticated;
drop policy if exists "Read visible overrides" on public.calendar_occurrence_overrides;
create policy "Read visible overrides" on public.calendar_occurrence_overrides for select to authenticated using (exists (select 1 from public.calendar_events e where e.id = event_id));
drop policy if exists "Owners manage overrides" on public.calendar_occurrence_overrides;
create policy "Owners manage overrides" on public.calendar_occurrence_overrides for all to authenticated using (exists (select 1 from public.calendar_events e where e.id = event_id and e.owner_id = auth.uid())) with check (exists (select 1 from public.calendar_events e where e.id = event_id and e.owner_id = auth.uid()));
drop policy if exists "Approved users see accessible events" on public.calendar_events;
create policy "Approved users see accessible events" on public.calendar_events for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_status = 'approved') and (owner_id = auth.uid() or shared));
drop policy if exists "Approved owners create events" on public.calendar_events;
create policy "Approved owners create events" on public.calendar_events for insert to authenticated with check (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_status = 'approved' and p.full_name = owner_name));
drop policy if exists "Approved owners update events" on public.calendar_events;
create policy "Approved owners update events" on public.calendar_events for update to authenticated using (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_status = 'approved')) with check (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_status = 'approved' and p.full_name = owner_name));
drop policy if exists "Approved owners delete events" on public.calendar_events;
create policy "Approved owners delete events" on public.calendar_events for delete to authenticated using (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_status = 'approved'));
drop policy if exists "Read visible event completions" on public.calendar_completions;
create policy "Read visible event completions" on public.calendar_completions for select to authenticated using (exists (select 1 from public.calendar_events e where e.id = event_id));
drop policy if exists "Owners complete events" on public.calendar_completions;
create policy "Owners complete events" on public.calendar_completions for insert to authenticated with check (exists (select 1 from public.calendar_events e where e.id = event_id and e.owner_id = auth.uid()));
drop policy if exists "Owners undo completions" on public.calendar_completions;
create policy "Owners undo completions" on public.calendar_completions for delete to authenticated using (exists (select 1 from public.calendar_events e where e.id = event_id and e.owner_id = auth.uid()));
