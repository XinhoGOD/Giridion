create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.canonical_players (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  first_name text,
  last_name text,
  normalized_name text not null,
  position text,
  team_name text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists canonical_players_name_team on public.canonical_players(normalized_name, (coalesce(team_name, '')));

create table if not exists public.player_source_ids (
  id uuid primary key default gen_random_uuid(),
  canonical_player_id uuid not null references public.canonical_players(id) on delete cascade,
  source text not null check (source in ('espn','metabet')),
  source_player_id text not null,
  source_team_id text,
  source_team_name text,
  match_status text not null default 'pending_review' check (match_status in ('confirmed','automatic','pending_review','rejected')),
  match_confidence numeric(5,4) not null default 0,
  is_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(source, source_player_id),
  unique(canonical_player_id, source)
);

create table if not exists public.tracked_players (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  canonical_player_id uuid not null references public.canonical_players(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, canonical_player_id)
);

create table if not exists public.espn_snapshots (
  id uuid primary key default gen_random_uuid(), season int not null, captured_at timestamptz not null default now(), http_status int, response_hash text not null, raw_payload jsonb not null, created_at timestamptz not null default now(), unique(season, response_hash)
);

create table if not exists public.espn_observations (
  id bigserial primary key, snapshot_id uuid not null references public.espn_snapshots(id) on delete cascade, canonical_player_id uuid references public.canonical_players(id) on delete set null, espn_player_id text not null, metric_name text not null, metric_value numeric, captured_at timestamptz not null, created_at timestamptz not null default now(), unique(snapshot_id, espn_player_id, metric_name)
);

create table if not exists public.metabet_snapshots (
  id uuid primary key default gen_random_uuid(), endpoint text not null, captured_at timestamptz not null default now(), request_hash text not null, response_hash text not null, http_status int, raw_payload jsonb, created_at timestamptz not null default now(), unique(endpoint, request_hash, response_hash)
);

create table if not exists public.metabet_market_observations (
  id bigserial primary key, snapshot_id uuid not null references public.metabet_snapshots(id) on delete cascade, canonical_player_id uuid references public.canonical_players(id) on delete set null, metabet_player_id text not null, game_id text not null, team_id text, market_type text not null, market_title text, provider text not null, side text not null check(side in ('over','under','yes','no','cover','moneyline','unknown')), line_value numeric, price_american numeric, price_decimal numeric, price_fractional text, implied_probability numeric, cutoff_at timestamptz, captured_at timestamptz not null, created_at timestamptz not null default now(), unique(snapshot_id, metabet_player_id, game_id, market_type, provider, side)
);

create table if not exists public.poll_runs (
  id uuid primary key default gen_random_uuid(), source text not null, job_name text not null, started_at timestamptz not null, finished_at timestamptz, status text not null, records_seen int not null default 0, records_inserted int not null default 0, error_message text, created_at timestamptz not null default now()
);

create table if not exists public.alert_rules (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, canonical_player_id uuid not null references public.canonical_players(id) on delete cascade, source text not null, metric_name text not null, threshold_type text not null, threshold_value numeric not null, active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create index if not exists espn_observations_lookup on public.espn_observations(canonical_player_id, metric_name, captured_at desc);
create index if not exists metabet_observations_lookup on public.metabet_market_observations(canonical_player_id, provider, market_type, captured_at desc);
create index if not exists poll_runs_recent on public.poll_runs(started_at desc);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles(id,email,display_name) values(new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1))); return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.canonical_players enable row level security;
alter table public.player_source_ids enable row level security;
alter table public.tracked_players enable row level security;
alter table public.espn_snapshots enable row level security;
alter table public.espn_observations enable row level security;
alter table public.metabet_snapshots enable row level security;
alter table public.metabet_market_observations enable row level security;
alter table public.poll_runs enable row level security;
alter table public.alert_rules enable row level security;

create policy profiles_self on public.profiles for select using (auth.uid() = id);
create policy canonical_read on public.canonical_players for select using (true);
create policy source_ids_read on public.player_source_ids for select using (true);
create policy tracked_self on public.tracked_players for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy alert_self on public.alert_rules for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy espn_observations_read on public.espn_observations for select using (true);
create policy metabet_observations_read on public.metabet_market_observations for select using (true);

revoke all on table public.espn_snapshots, public.metabet_snapshots, public.poll_runs from anon, authenticated;
