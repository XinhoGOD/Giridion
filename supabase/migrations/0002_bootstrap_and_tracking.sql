create or replace function public.track_all_active_players()
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare inserted_count integer;
begin
  insert into public.tracked_players(user_id, canonical_player_id)
  select auth.uid(), id from public.canonical_players where active
  on conflict (user_id, canonical_player_id) do update set active = true, updated_at = now();
  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;

grant execute on function public.track_all_active_players() to authenticated;
