create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (
    username = btrim(username)
    and username ~ '^[A-Za-z0-9_]{3,20}$'
  )
);
create unique index profiles_username_lower_unique on public.profiles (lower(username));

create table public.puzzles (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null,
  version integer not null check (version > 0),
  title text not null,
  start_word text not null,
  display_order integer not null default 0,
  step_count integer not null default 0 check (step_count >= 0),
  state text not null default 'draft' check (state in ('draft', 'published', 'retired')),
  created_at timestamptz not null default now(),
  unique (series_id, version)
);

create table public.puzzle_steps (
  puzzle_id uuid not null references public.puzzles(id) on delete restrict,
  step_index integer not null check (step_index > 0),
  clue text not null,
  answer text not null,
  primary key (puzzle_id, step_index)
);

create table public.active_runs (
  id uuid primary key default gen_random_uuid(),
  puzzle_id uuid not null references public.puzzles(id) on delete restrict,
  user_id uuid references auth.users(id) on delete cascade,
  capability_hash bytea not null,
  start_request_id uuid not null unique,
  start_payload_hash bytea not null,
  started_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  current_step integer not null default 1 check (current_step > 0),
  status text not null default 'active' check (status in ('active', 'completed', 'abandoned', 'expired')),
  completed_at timestamptz,
  duration_ms bigint check (duration_ms >= 0)
);
create index active_runs_expiry_idx on public.active_runs (expires_at);
create index active_runs_user_puzzle_idx on public.active_runs (user_id, puzzle_id) where status = 'active';

create table public.run_submissions (
  run_id uuid not null references public.active_runs(id) on delete cascade,
  request_id uuid not null,
  payload_hash bytea not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key (run_id, request_id)
);

create table public.best_times (
  user_id uuid not null references auth.users(id) on delete cascade,
  puzzle_id uuid not null references public.puzzles(id) on delete restrict,
  duration_ms bigint not null check (duration_ms >= 0),
  completed_at timestamptz not null,
  primary key (user_id, puzzle_id)
);
create index best_times_puzzle_duration_idx on public.best_times (puzzle_id, duration_ms);

create table public.request_limits (
  limit_key text not null,
  window_start timestamptz not null,
  hit_count integer not null check (hit_count > 0),
  primary key (limit_key, window_start)
);

create function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text := btrim(coalesce(new.raw_user_meta_data ->> 'username', ''));
begin
  if requested_username !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception using errcode = 'P0001', message = 'username_invalid';
  end if;

  insert into public.profiles (user_id, username)
  values (new.id, requested_username);
  return new;
exception
  when unique_violation then
    raise exception using errcode = 'P0001', message = 'username_taken';
end;
$$;
revoke all on function public.create_profile_for_auth_user() from public, anon, authenticated;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_auth_user();

create function public.guard_puzzle_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.state <> 'draft' then
      raise exception 'published_or_retired_puzzle_immutable';
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    if new.state <> 'draft' then
      raise exception 'puzzles_must_be_created_as_draft';
    end if;
    select count(*)::integer into new.step_count from public.puzzle_steps where puzzle_id = new.id;
    return new;
  end if;

  if old.state = 'draft' then
    if new.state not in ('draft', 'published') then
      raise exception 'invalid_puzzle_state_transition';
    end if;
    select count(*)::integer into new.step_count from public.puzzle_steps where puzzle_id = new.id;
    return new;
  end if;

  if old.state = 'published' and new.state = 'retired'
    and (new.id, new.series_id, new.version, new.title, new.start_word, new.display_order, new.step_count, new.created_at)
      is not distinct from
        (old.id, old.series_id, old.version, old.title, old.start_word, old.display_order, old.step_count, old.created_at) then
    return new;
  end if;
  raise exception 'published_or_retired_puzzle_immutable';
end;
$$;
create trigger puzzles_immutable_before_write
  before insert or update or delete on public.puzzles
  for each row execute function public.guard_puzzle_version();

create function public.guard_puzzle_step_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_id uuid := case when tg_op = 'DELETE' then old.puzzle_id else new.puzzle_id end;
  parent_state text;
begin
  if tg_op = 'UPDATE' and old.puzzle_id <> new.puzzle_id then
    raise exception 'puzzle_step_parent_is_immutable';
  end if;

  select state into parent_state from public.puzzles where id = target_id for update;
  if parent_state is null or parent_state <> 'draft' then
    raise exception 'published_or_missing_puzzle_steps_are_immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger puzzle_steps_guard_before_write
  before insert or update or delete on public.puzzle_steps
  for each row execute function public.guard_puzzle_step_write();

create function public.sync_safe_step_count()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  target_id uuid := case when tg_op = 'DELETE' then old.puzzle_id else new.puzzle_id end;
begin
  update public.puzzles p
  set step_count = (select count(*)::integer from public.puzzle_steps s where s.puzzle_id = target_id)
  where p.id = target_id and p.state = 'draft';
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.guard_puzzle_version() from public, anon, authenticated;
revoke all on function public.guard_puzzle_step_write() from public, anon, authenticated;
revoke all on function public.sync_safe_step_count() from public, anon, authenticated;
create trigger puzzle_steps_sync_count_after_write
  after insert or update or delete on public.puzzle_steps
  for each row execute function public.sync_safe_step_count();

create view public.puzzle_summaries with (security_invoker = true) as
select id, series_id, version, title, start_word, display_order, step_count
from public.puzzles
where state = 'published';

create function public.increment_request_limit(p_limit_key text, p_window_start timestamptz, p_maximum integer, p_window_seconds integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  current_count integer;
begin
  insert into public.request_limits (limit_key, window_start, hit_count)
  values (p_limit_key, p_window_start, 1)
  on conflict (limit_key, window_start)
  do update set hit_count = public.request_limits.hit_count + 1
  returning hit_count into current_count;

  if current_count > p_maximum then
    return greatest(1, ceil(extract(epoch from (p_window_start + make_interval(secs => p_window_seconds) - clock_timestamp())))::integer);
  end if;
  return 0;
end;
$$;

create function public.prune_ephemeral_rows()
returns void
language plpgsql
set search_path = ''
as $$
begin
  with doomed as (
    select ctid from public.active_runs
    where expires_at < clock_timestamp() - interval '24 hours'
    order by expires_at limit 100
  ) delete from public.active_runs r using doomed d where r.ctid = d.ctid;

  with doomed as (
    select ctid from public.request_limits
    where window_start < date_trunc('minute', clock_timestamp()) - interval '2 days'
    order by window_start limit 100
  ) delete from public.request_limits r using doomed d where r.ctid = d.ctid;
end;
$$;

create function public.create_run(
  p_puzzle_id uuid,
  p_user_id uuid,
  p_token_hash bytea,
  p_client_key_hash bytea,
  p_start_request_id uuid,
  p_start_payload_hash bytea
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  existing_run public.active_runs%rowtype;
  selected_puzzle public.puzzles%rowtype;
  retry_seconds integer := 0;
  ip_retry integer;
  user_retry integer;
  first_clue text;
  result public.active_runs%rowtype;
begin
  perform public.prune_ephemeral_rows();
  perform pg_advisory_xact_lock(hashtextextended(p_start_request_id::text, 0));
  select * into existing_run from public.active_runs where start_request_id = p_start_request_id;
  if found then
    if existing_run.start_payload_hash <> p_start_payload_hash
      or existing_run.capability_hash <> p_token_hash
      or existing_run.user_id is distinct from p_user_id then
      return jsonb_build_object('outcome', 'idempotency_conflict');
    end if;
    select * into selected_puzzle from public.puzzles where id = existing_run.puzzle_id;
    select clue into first_clue from public.puzzle_steps where puzzle_id = existing_run.puzzle_id and step_index = 1;
    return jsonb_build_object('run_id', existing_run.id, 'start_word', selected_puzzle.start_word, 'step_index', 1, 'clue', first_clue);
  end if;

  select * into selected_puzzle from public.puzzles where id = p_puzzle_id and state = 'published' for share;
  if not found then return jsonb_build_object('outcome', 'not_found'); end if;

  if p_user_id is not null then
    user_retry := public.increment_request_limit('account:' || p_user_id::text, date_trunc('hour', clock_timestamp() at time zone 'UTC') at time zone 'UTC', 10, 3600);
  else
    user_retry := 0;
  end if;
  ip_retry := public.increment_request_limit('ip:' || encode(p_client_key_hash, 'hex'), date_trunc('hour', clock_timestamp() at time zone 'UTC') at time zone 'UTC', 10, 3600);
  if greatest(user_retry, ip_retry) > 0 then
    return jsonb_build_object('outcome', 'rate_limited', 'retry_after', greatest(user_retry, ip_retry));
  end if;

  insert into public.active_runs (puzzle_id, user_id, capability_hash, start_request_id, start_payload_hash, expires_at)
  values (p_puzzle_id, p_user_id, p_token_hash, p_start_request_id, p_start_payload_hash, clock_timestamp() + interval '24 hours')
  returning * into result;
  select clue into first_clue from public.puzzle_steps where puzzle_id = p_puzzle_id and step_index = 1;
  return jsonb_build_object('run_id', result.id, 'start_word', selected_puzzle.start_word, 'step_index', 1, 'clue', first_clue);
end;
$$;

create function public.submit_answer(
  p_run_id uuid,
  p_user_id uuid,
  p_token_hash bytea,
  p_expected_step integer,
  p_request_id uuid,
  p_answer text
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  run public.active_runs%rowtype;
  prior public.run_submissions%rowtype;
  canonical_hash bytea := extensions.digest(convert_to(p_expected_step::text || ':' || p_answer, 'UTF8'), 'sha256');
  expected_answer text;
  next_clue text;
  puzzle_steps integer;
  response jsonb;
  retry_seconds integer;
  old_best bigint;
  is_new_best boolean := false;
  now_at timestamptz := clock_timestamp();
begin
  select * into run from public.active_runs where id = p_run_id for update;
  if not found or run.capability_hash <> p_token_hash or (run.user_id is not null and run.user_id is distinct from p_user_id) then
    return jsonb_build_object('outcome', 'unauthorized');
  end if;

  select * into prior from public.run_submissions where run_id = p_run_id and request_id = p_request_id;
  if found then
    if prior.payload_hash <> canonical_hash then return jsonb_build_object('outcome', 'idempotency_conflict'); end if;
    return prior.response;
  end if;

  if run.status <> 'active' then return jsonb_build_object('outcome', run.status); end if;
  if run.expires_at <= now_at then
    update public.active_runs set status = 'expired' where id = p_run_id;
    return jsonb_build_object('outcome', 'expired');
  end if;
  if p_expected_step <> run.current_step then return jsonb_build_object('outcome', 'stale_step', 'step_index', run.current_step); end if;

  perform public.prune_ephemeral_rows();
  retry_seconds := public.increment_request_limit('run:' || p_run_id::text, date_trunc('minute', now_at at time zone 'UTC') at time zone 'UTC', 12, 60);
  if retry_seconds > 0 then return jsonb_build_object('outcome', 'rate_limited', 'retry_after', retry_seconds); end if;

  select answer into expected_answer from public.puzzle_steps where puzzle_id = run.puzzle_id and step_index = run.current_step;
  if expected_answer is null then return jsonb_build_object('outcome', 'invalid_puzzle'); end if;

  if p_answer <> expected_answer then
    response := jsonb_build_object('outcome', 'wrong', 'step_index', run.current_step);
  else
    select step_count into puzzle_steps from public.puzzles where id = run.puzzle_id;
    if run.current_step < puzzle_steps then
      select clue into next_clue from public.puzzle_steps where puzzle_id = run.puzzle_id and step_index = run.current_step + 1;
      update public.active_runs set current_step = current_step + 1 where id = p_run_id;
      response := jsonb_build_object('outcome', 'advanced', 'step_index', run.current_step + 1, 'clue', next_clue);
    else
      update public.active_runs
      set status = 'completed', completed_at = now_at, duration_ms = floor(extract(epoch from (now_at - started_at)) * 1000)::bigint
      where id = p_run_id returning * into run;
      if run.user_id is not null then
        perform 1 from public.profiles where user_id = run.user_id for update;
        select duration_ms into old_best from public.best_times where user_id = run.user_id and puzzle_id = run.puzzle_id;
        is_new_best := not found or run.duration_ms < old_best;
        insert into public.best_times (user_id, puzzle_id, duration_ms, completed_at)
        values (run.user_id, run.puzzle_id, run.duration_ms, run.completed_at)
        on conflict (user_id, puzzle_id) do update
          set duration_ms = excluded.duration_ms, completed_at = excluded.completed_at
          where excluded.duration_ms < public.best_times.duration_ms;
      end if;
      response := jsonb_build_object('outcome', 'completed', 'step_index', run.current_step, 'duration_ms', run.duration_ms, 'new_best', is_new_best);
    end if;
  end if;

  insert into public.run_submissions (run_id, request_id, payload_hash, response)
  values (p_run_id, p_request_id, canonical_hash, response);
  return response;
end;
$$;

create function public.abandon_run(p_run_id uuid, p_user_id uuid, p_token_hash bytea)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  run public.active_runs%rowtype;
begin
  select * into run from public.active_runs where id = p_run_id for update;
  if not found or run.capability_hash <> p_token_hash or (run.user_id is not null and run.user_id is distinct from p_user_id) then
    return jsonb_build_object('outcome', 'unauthorized');
  end if;
  if run.status = 'active' and run.expires_at > clock_timestamp() then
    update public.active_runs set status = 'abandoned' where id = p_run_id;
    return jsonb_build_object('outcome', 'abandoned');
  end if;
  if run.status = 'active' then
    update public.active_runs set status = 'expired' where id = p_run_id;
    return jsonb_build_object('outcome', 'expired');
  end if;
  return jsonb_build_object('outcome', run.status);
end;
$$;

create function public.get_public_leaderboard(p_puzzle_id uuid)
returns table (rank bigint, username text, duration_ms bigint)
language sql
security invoker
set search_path = ''
as $$
  with ranked as (
    select public.best_times.duration_ms,
      public.profiles.username,
      rank() over (order by public.best_times.duration_ms) as score_rank
    from public.best_times
    join public.profiles on public.profiles.user_id = public.best_times.user_id
    join public.puzzles on public.puzzles.id = public.best_times.puzzle_id
    where public.best_times.puzzle_id = p_puzzle_id
      and public.puzzles.state in ('published', 'retired')
  )
  select score_rank, username, duration_ms
  from ranked
  where score_rank <= 10
  order by score_rank, lower(username) collate "C";
$$;

alter table public.profiles enable row level security;
alter table public.puzzles enable row level security;
alter table public.puzzle_steps enable row level security;
alter table public.active_runs enable row level security;
alter table public.run_submissions enable row level security;
alter table public.best_times enable row level security;
alter table public.request_limits enable row level security;

create policy profiles_read_own on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy puzzles_published_read on public.puzzles for select to anon, authenticated using (state = 'published');
create policy best_times_read_own on public.best_times for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.profiles, public.puzzles, public.puzzle_steps, public.active_runs, public.run_submissions, public.best_times, public.request_limits from public, anon, authenticated;
grant select on public.puzzle_summaries to anon, authenticated;
grant select on public.puzzles to anon, authenticated;
grant select on public.profiles, public.best_times to authenticated;
grant update (username) on public.profiles to authenticated;
grant usage on schema public to anon, authenticated;
grant usage on schema extensions to service_role;
grant all on public.profiles, public.puzzles, public.puzzle_steps, public.active_runs, public.run_submissions, public.best_times, public.request_limits to service_role;

revoke all on function public.increment_request_limit(text, timestamptz, integer, integer) from public, anon, authenticated;
revoke all on function public.prune_ephemeral_rows() from public, anon, authenticated;
revoke all on function public.create_run(uuid, uuid, bytea, bytea, uuid, bytea) from public, anon, authenticated;
revoke all on function public.submit_answer(uuid, uuid, bytea, integer, uuid, text) from public, anon, authenticated;
revoke all on function public.abandon_run(uuid, uuid, bytea) from public, anon, authenticated;
revoke all on function public.get_public_leaderboard(uuid) from public, anon, authenticated;
grant execute on function public.increment_request_limit(text, timestamptz, integer, integer) to service_role;
grant execute on function public.prune_ephemeral_rows() to service_role;
grant execute on function public.create_run(uuid, uuid, bytea, bytea, uuid, bytea) to service_role;
grant execute on function public.submit_answer(uuid, uuid, bytea, integer, uuid, text) to service_role;
grant execute on function public.abandon_run(uuid, uuid, bytea) to service_role;
grant execute on function public.get_public_leaderboard(uuid) to service_role;
