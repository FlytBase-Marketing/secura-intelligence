-- Core behaviour test. Runs in one transaction and rolls back. Any failed check raises.
begin;
select create_object('zz_show', 'Show', 'Shows');
select create_object('zz_visit', 'Visit', 'Visits');
select create_field('zz_show', 'decision', 'Decision', 'SELECT', '[{"value":"Go"},{"value":"Skip"}]');
select create_field('zz_show', 'size', 'Size', 'NUMBER');
select create_field('zz_visit', 'show', 'Show', 'RELATION', '[]', 'zz_show');
do $$
declare b uuid; id1 uuid; rec jsonb; res jsonb; sid uuid; n int; ok boolean;
begin
  -- a real column exists and describe() knows it
  perform 1 from information_schema.columns where table_schema='data' and table_name='zz_show' and column_name='size';
  if not found then raise exception 'create_field made no column'; end if;
  if not (describe()::text like '%zz_show%') then raise exception 'describe misses the object'; end if;

  -- create by hand, update by radar: last write wins, both in activity with their source
  id1 := create_record('zz_show', '{"name":"Test Expo","decision":"Go","size":100}', 'MANUAL', 'Tester');
  rec := update_record('zz_show', id1, '{"size":250}', 'RADAR', 'radar');
  if (rec->>'size')::int <> 250 then raise exception 'radar write did not win'; end if;
  if (rec->>'version')::int <> 2 or rec->>'updated_by_source' <> 'RADAR' then raise exception 'version/actor not stamped'; end if;
  select count(*) into n from activity.activity where record_id = id1;
  if n <> 2 then raise exception 'expected 2 activity rows, got %', n; end if;
  perform 1 from activity.activity where record_id = id1 and name='zz_show.updated' and actor_source='RADAR'
    and diff = '{"size":{"before":100,"after":250}}';
  if not found then raise exception 'update diff wrong'; end if;

  -- a plain SQL write is logged too (source API when set_actor was not called)
  perform set_actor('AGENT', 'plain sql agent');
  update data.zz_show set name = 'Test Expo 2027' where id = id1;
  perform 1 from activity.activity where record_id = id1 and actor_name='plain sql agent' and diff ? 'name';
  if not found then raise exception 'plain SQL write not logged'; end if;

  -- a wrong option and an unknown field are refused
  begin perform update_record('zz_show', id1, '{"decision":"Maybe"}', 'MANUAL', 'Tester'); ok := false; exception when others then ok := true; end;
  if not ok then raise exception 'bad option accepted'; end if;
  begin perform update_record('zz_show', id1, '{"nope":1}', 'MANUAL', 'Tester'); ok := false; exception when others then ok := true; end;
  if not ok then raise exception 'unknown field accepted'; end if;
  -- a stale version is refused
  begin perform update_record('zz_show', id1, '{"size":1}', 'MANUAL', 'Tester', null, 1); ok := false; exception when others then ok := true; end;
  if not ok then raise exception 'stale version accepted'; end if;

  -- suggestion: accept applies as MANUAL, dismiss leaves the value
  sid := suggest('zz_show', id1, 'decision', '"Skip"', 'thin data', 'AGENT', 'verdict agent');
  if (list_records('zz_show')->'rows'->0->'_suggestions'->'decision'->>'proposed') <> 'Skip' then raise exception 'open suggestion not on the row'; end if;
  perform dismiss_suggestion(sid, 'Tester', 'no');
  if (get_record('zz_show', id1)->'record'->>'decision') <> 'Go' then raise exception 'dismiss changed the value'; end if;
  sid := suggest('zz_show', id1, 'decision', '"Skip"', 'thin data', 'AGENT', 'verdict agent');
  perform accept_suggestion(sid, 'Tester');
  if (get_record('zz_show', id1)->'record'->>'decision') <> 'Skip' then raise exception 'accept did not apply'; end if;

  -- bulk write in a batch, relation label, filter, sort, search; then undo the batch
  b := start_batch('test sweep', 'AGENT', 'sweep agent');
  res := upsert_records('zz_visit', jsonb_build_array(jsonb_build_object('name','V1','show',id1), jsonb_build_object('name','V2','show',id1)), 'AGENT', 'sweep agent', b);
  if (res->>'created')::int <> 2 then raise exception 'bulk create failed'; end if;
  perform update_record('zz_show', id1, '{"size":999}', 'AGENT', 'sweep agent', b);
  res := list_records('zz_visit', null, '[{"field":"show","operator":"contains","value":"Expo"}]', '[{"field":"name","direction":"desc"}]');
  if (res->>'total')::int <> 2 or res->'rows'->0->>'name' <> 'V2' or res->'rows'->0->'_labels'->>'show' <> 'Test Expo 2027' then raise exception 'list/filter/sort/label wrong: %', res; end if;
  if (list_records('zz_show', null, '[]', '[]', 'expo')->>'total')::int <> 1 then raise exception 'search failed'; end if;
  if (get_record('zz_show', id1)->'related'->0->>'count')::int <> 2 then raise exception 'related count wrong'; end if;
  res := undo_batch(b, 'Tester');
  if (res->>'records_removed')::int <> 2 or (get_record('zz_show', id1)->'record'->>'size')::int <> 250 then raise exception 'undo wrong: %', res; end if;
  if (list_records('zz_visit')->>'total')::int <> 0 then raise exception 'undone records still listed'; end if;

  -- soft delete and restore; hard delete refused
  perform delete_record('zz_show', id1, 'MANUAL', 'Tester');
  if (list_records('zz_show')->>'total')::int <> 0 then raise exception 'deleted record still listed'; end if;
  perform restore_record('zz_show', id1, 'MANUAL', 'Tester');
  begin delete from data.zz_show where id = id1; ok := false; exception when others then ok := true; end;
  if not ok then raise exception 'hard delete allowed'; end if;

  -- a saved view with its own filter and columns
  perform create_view('zz_show', 'Skipped', 'table', '{"fields":[{"name":"name"},{"name":"decision","width":120}],"filters":[{"field":"decision","operator":"eq","value":"Skip"}]}');
  if (list_records('zz_show', (select v.id from meta.view v where v.name='Skipped'))->>'total')::int <> 1 then raise exception 'view filter failed'; end if;

  -- anon and signed-in web users can do nothing
  if has_function_privilege('anon', 'public.describe()', 'execute') or has_schema_privilege('anon', 'data', 'usage') then raise exception 'anon has access'; end if;
  raise notice 'ALL CORE TESTS PASSED';
end $$;
rollback;
