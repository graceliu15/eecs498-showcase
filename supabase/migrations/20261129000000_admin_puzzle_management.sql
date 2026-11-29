create function public.publish_puzzle_revision(
  p_source_id uuid,
  p_title text,
  p_start_word text,
  p_steps jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_puzzle public.puzzles%rowtype;
  next_version integer;
  new_id uuid;
begin
  select * into source_puzzle
  from public.puzzles
  where id = p_source_id and state = 'published'
  for update;
  if not found then raise exception 'published_puzzle_not_found'; end if;
  if jsonb_typeof(p_steps) <> 'array' or jsonb_array_length(p_steps) < 1 then
    raise exception 'puzzle_steps_required';
  end if;

  select coalesce(max(version), 0) + 1 into next_version
  from public.puzzles where series_id = source_puzzle.series_id;

  insert into public.puzzles (series_id, version, title, start_word, display_order, state)
  values (source_puzzle.series_id, next_version, p_title, p_start_word, source_puzzle.display_order, 'draft')
  returning id into new_id;

  insert into public.puzzle_steps (puzzle_id, step_index, clue, answer)
  select new_id, item.ordinality::integer, item.value ->> 'clue', item.value ->> 'answer'
  from jsonb_array_elements(p_steps) with ordinality as item(value, ordinality);

  update public.puzzles set state = 'published' where id = new_id;
  update public.puzzles set state = 'retired' where id = p_source_id;
  return new_id;
end;
$$;

create function public.retire_published_puzzle(p_puzzle_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.puzzles set state = 'retired'
  where id = p_puzzle_id and state = 'published';
  if not found then raise exception 'published_puzzle_not_found'; end if;
end;
$$;

revoke all on function public.publish_puzzle_revision(uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.retire_published_puzzle(uuid) from public, anon, authenticated;
grant execute on function public.publish_puzzle_revision(uuid, text, text, jsonb) to service_role;
grant execute on function public.retire_published_puzzle(uuid) to service_role;
