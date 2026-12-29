-- create survive72 core tables and buddy rpc
-- Survive72 MVP schema: 3 RLS-protected tables + 1 minimal SECURITY DEFINER buddy share RPC.
-- Strictly zero anon grant on public.household_plans; zero client grants on public.api_rate_limits.

-- 1. public.household_plans (owner-only, never granted to anon)
create table public.household_plans (
  id                   bigint generated always as identity primary key,
  owner_id             text not null default auth.uid() references auth."user"(id) on delete cascade,
  area_label           text not null,
  postal_area          text not null default '',
  meeting_shelter      text not null,
  shelter_source_url   text not null default '',
  shelter_source_title text not null default '',
  water_station        text not null default '',
  winter_low_c         integer not null default 1,
  walk_minutes         integer not null default 12,
  starter_deck_ids     jsonb not null default '[]'::jsonb,
  winning_deck_ids     jsonb not null default '[]'::jsonb,
  shared_checklist     jsonb not null default '[]'::jsonb,
  best_rank            text not null default 'S' check (best_rank in ('S', 'A', 'B')),
  private_notes        text not null default '',
  buddy_role           text not null default '',
  share_token          uuid not null default gen_random_uuid() unique,
  is_share_enabled     boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index household_plans_owner_idx on public.household_plans (owner_id);

alter table public.household_plans enable row level security;

create policy "household_plans_select_own" on public.household_plans for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "household_plans_insert_own" on public.household_plans for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "household_plans_update_own" on public.household_plans for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "household_plans_delete_own" on public.household_plans for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.household_plans to authenticated;

-- 2. public.simulation_runs (authenticated own rows + anon expiring guest rows)
create table public.simulation_runs (
  id               bigint generated always as identity primary key,
  owner_id         text default auth.uid() references auth."user"(id) on delete cascade,
  is_guest         boolean not null default false,
  guest_session_id text,
  area_label       text not null,
  deck_ids         jsonb not null default '[]'::jsonb,
  survived         boolean not null,
  rank             text check (rank is null or rank in ('S', 'A', 'B')),
  failed_hour      integer,
  failed_gauge     text,
  final_gauges     jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  expires_at       timestamptz not null default (now() + interval '7 days')
);

create index simulation_runs_owner_idx on public.simulation_runs (owner_id);
create index simulation_runs_guest_session_idx on public.simulation_runs (guest_session_id)
  where guest_session_id is not null;

alter table public.simulation_runs enable row level security;

create policy "simulation_runs_auth_select_own" on public.simulation_runs for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "simulation_runs_auth_insert_own" on public.simulation_runs for insert
  to authenticated with check (is_guest = false and owner_id = (select auth.uid()));
create policy "simulation_runs_auth_delete_own" on public.simulation_runs for delete
  to authenticated using (owner_id = (select auth.uid()));

create policy "simulation_runs_anon_insert_guest" on public.simulation_runs for insert
  to anon with check (
    is_guest = true
    and owner_id is null
    and guest_session_id is not null
    and char_length(guest_session_id) >= 16
  );
create policy "simulation_runs_anon_select_guest" on public.simulation_runs for select
  to anon using (
    is_guest = true
    and owner_id is null
    and guest_session_id is not null
    and expires_at > now()
  );

grant select, insert, delete on public.simulation_runs to authenticated;
grant select, insert on public.simulation_runs to anon;

-- 3. public.api_rate_limits (server-side service_role only; zero anon/authenticated grants)
create table public.api_rate_limits (
  id            bigint generated always as identity primary key,
  bucket_key    text not null,
  rate_date     date not null default current_date,
  request_count integer not null default 1,
  updated_at    timestamptz not null default now(),
  unique (bucket_key, rate_date)
);

alter table public.api_rate_limits enable row level security;

-- 4. Privacy-safe buddy share RPC (never exposes private_notes, owner_id, id, or share_token)
create function public.get_buddy_plan(p_token uuid)
returns table (
  area_label           text,
  meeting_shelter      text,
  shelter_source_url   text,
  shelter_source_title text,
  water_station        text,
  winter_low_c         integer,
  walk_minutes         integer,
  buddy_role           text,
  shared_checklist     jsonb,
  updated_at           timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    hp.area_label,
    hp.meeting_shelter,
    hp.shelter_source_url,
    hp.shelter_source_title,
    hp.water_station,
    hp.winter_low_c,
    hp.walk_minutes,
    hp.buddy_role,
    hp.shared_checklist,
    hp.updated_at
  from public.household_plans hp
  where hp.share_token = p_token
    and hp.is_share_enabled = true
  limit 1
$$;

revoke execute on function public.get_buddy_plan(uuid) from public;
grant execute on function public.get_buddy_plan(uuid) to anon, authenticated;
