-- Events database: the one read and write path for the app, agents and the radar (17 Dec 2026).
-- Every function is driven by meta.*, so it works for any object or field added later.

-- ───────────────────────── batches ─────────────────────────
create or replace function public.start_batch(p_name text, p_source text, p_actor text, p_brief text default null)
returns uuid language plpgsql security definer set search_path = public, meta, data, activity as $$
declare b uuid;
begin
  insert into activity.batch (name, source, actor_name, brief) values (p_name, p_source, p_actor, p_brief) returning id into b;
  return b;
end $$;

-- ───────────────────────── internal helpers ─────────────────────────
-- The writable columns named in a jsonb row (unknown keys raise, so a typo never vanishes silently).
create or replace function meta.writable_columns(p_object text, p_values jsonb, p_allow_id boolean) returns text[] language plpgsql stable as $$
declare cols text[] := '{}'; k text; oid uuid := meta.object_id(p_object);
begin
  for k in select jsonb_object_keys(p_values) loop
    if k = 'id' and p_allow_id then cols := cols || k; continue; end if;
    if k in ('position', 'deleted_at') then cols := cols || k; continue; end if;
    if k like '\_%' then continue; end if;                       -- keys starting with _ are display extras, ignored
    if not exists (select 1 from meta.field f where f.object_id = oid and f.name = k and not f.is_system) then
      raise exception 'No field "%" on %. Call describe() to see the fields, or create_field() to add it.', k, p_object using errcode = '42703';
    end if;
    cols := cols || k;
  end loop;
  return cols;
end $$;

create or replace function meta.col_list(p_cols text[]) returns text language sql immutable as
$$ select string_agg(format('%I', c), ', ') from unnest(p_cols) c $$;

-- relation labels and open suggestions for one row, as display extras
create or replace function meta.extras_sql(p_object text) returns text language plpgsql stable as $$
declare parts text := ''; f record;
begin
  for f in select fl.name, fl.relation_object from meta.field fl where fl.object_id = meta.object_id(p_object) and fl.type = 'RELATION' and fl.is_active loop
    parts := parts || format('%L, (select r.name from data.%I r where r.id = t.%I), ', f.name, f.relation_object, f.name);
  end loop;
  return format($f$jsonb_build_object('_labels', jsonb_strip_nulls(jsonb_build_object(%s'_', null)),
    '_suggestions', (select coalesce(jsonb_object_agg(s.field, jsonb_build_object('id', s.id, 'proposed', s.proposed, 'reason', s.reason, 'by', s.actor_name, 'source', s.actor_source)), '{}')
                     from activity.suggestion s where s.object = %L and s.record_id = t.id and s.status = 'open'))$f$, parts, p_object);
end $$;

-- ───────────────────────── read ─────────────────────────
-- p_filters: [{field, operator, value}]  p_sorts: [{field, direction}]  A view's own filters and sorts apply first.
create or replace function public.list_records(
  p_object text, p_view uuid default null, p_filters jsonb default '[]', p_sorts jsonb default '[]',
  p_search text default null, p_limit int default 100, p_offset int default 0, p_include_deleted boolean default false)
returns jsonb language plpgsql stable security definer set search_path = public, meta, data, activity as $$
declare
  oid uuid := meta.object_id(p_object); w text := 'true'; ob text := ''; x jsonb; f meta.field; col text; val text; op text;
  filters jsonb := coalesce(p_filters, '[]'); sorts jsonb := coalesce(p_sorts, '[]'); res jsonb;
begin
  if p_view is not null then
    filters := (select coalesce(jsonb_agg(jsonb_build_object('field', fl.name, 'operator', vf.operator, 'value', vf.value)), '[]')
                from meta.view_filter vf join meta.field fl on fl.id = vf.field_id where vf.view_id = p_view) || filters;
    if jsonb_array_length(sorts) = 0 then
      sorts := (select coalesce(jsonb_agg(jsonb_build_object('field', fl.name, 'direction', vs.direction) order by vs.position), '[]')
                from meta.view_sort vs join meta.field fl on fl.id = vs.field_id where vs.view_id = p_view);
    end if;
  end if;
  if not p_include_deleted then w := 't.deleted_at is null'; end if;
  for x in select * from jsonb_array_elements(filters) loop
    f := meta.field_row(p_object, x ->> 'field'); op := x ->> 'operator'; val := x ->> 'value';
    col := case when f.type = 'RELATION' then format('(select r.name from data.%I r where r.id = t.%I)', f.relation_object, f.name)
                when f.type = 'MULTI_SELECT' then format('array_to_string(t.%I, '', '')', f.name)
                else format('t.%I', f.name) end;
    w := w || ' and ' || case op
      when 'eq' then case when f.type = 'RELATION' and val ~ '^[0-9a-f-]{36}$' then format('t.%I = %L', f.name, val) else format('%s::text = %L', col, val) end
      when 'neq' then format('%s::text is distinct from %L', col, val)
      when 'contains' then format('%s::text ilike %L', col, '%' || replace(replace(val, '%', '\%'), '_', '\_') || '%')
      when 'not_contains' then format('coalesce(%s::text, '''') not ilike %L', col, '%' || replace(replace(val, '%', '\%'), '_', '\_') || '%')
      when 'is_empty' then format('(%s is null or %s::text = '''')', col, col)
      when 'is_not_empty' then format('(%s is not null and %s::text <> '''')', col, col)
      when 'gt' then format('%s > %L', col, val) when 'gte' then format('%s >= %L', col, val)
      when 'lt' then format('%s < %L', col, val) when 'lte' then format('%s <= %L', col, val)
      when 'in' then format('%s::text = any (%L::text[])', col, (select array_agg(e) from jsonb_array_elements_text(x -> 'value') e))
      else null end;
    if w is null then raise exception 'Unknown filter operator %.', op; end if;
  end loop;
  if coalesce(trim(p_search), '') <> '' then
    w := w || format(' and (t.search @@ plainto_tsquery(''simple'', %L) or t.name ilike %L)', p_search, '%' || p_search || '%');
  end if;
  for x in select * from jsonb_array_elements(sorts) loop
    f := meta.field_row(p_object, x ->> 'field');
    col := case when f.type = 'RELATION' then format('(select r.name from data.%I r where r.id = t.%I)', f.relation_object, f.name) else format('t.%I', f.name) end;
    ob := ob || col || case when x ->> 'direction' = 'desc' then ' desc' else ' asc' end || ' nulls last, ';
  end loop;
  ob := ob || 't.position asc nulls last, t.name asc nulls last, t.id';
  execute format($f$select jsonb_build_object(
      'total', (select count(*) from data.%1$I t where %2$s),
      'rows', coalesce((select jsonb_agg(row) from (
          select (to_jsonb(t) - 'search') || %3$s as row from data.%1$I t where %2$s order by %4$s limit %5$s offset %6$s) q), '[]'))$f$,
    p_object, w, meta.extras_sql(p_object), ob, least(greatest(p_limit, 1), 1000), greatest(p_offset, 0)) into res;
  return res;
end $$;

create or replace function public.get_record(p_object text, p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public, meta, data, activity as $$
declare rec jsonb; rel jsonb := '[]'; f record; n bigint;
begin
  perform meta.object_id(p_object);
  execute format('select (to_jsonb(t) - ''search'') || %s from data.%I t where t.id = $1', meta.extras_sql(p_object), p_object) into rec using p_id;
  if rec is null then raise exception 'No % with id %.', p_object, p_id using errcode = 'P0002'; end if;
  -- records of other objects that point at this one (e.g. an event's attendance)
  for f in select o.name as object, o.label_plural, fl.name as field from meta.field fl join meta.object o on o.id = fl.object_id
            where fl.type = 'RELATION' and fl.relation_object = p_object and fl.is_active and o.is_active order by o.position loop
    execute format('select count(*) from data.%I where %I = $1 and deleted_at is null', f.object, f.field) into n using p_id;
    rel := rel || jsonb_build_object('object', f.object, 'label', f.label_plural, 'field', f.field, 'count', n);
  end loop;
  return jsonb_build_object(
    'record', rec,
    'related', rel,
    'suggestions', (select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc), '[]') from activity.suggestion s where s.object = p_object and s.record_id = p_id),
    'activity', (select coalesce(jsonb_agg(to_jsonb(a) order by a.happened_at desc, a.id desc), '[]')
                 from (select * from activity.activity where object = p_object and record_id = p_id order by happened_at desc, id desc limit 300) a));
end $$;

-- ───────────────────────── write ─────────────────────────
create or replace function public.create_record(
  p_object text, p_values jsonb, p_source text, p_actor text, p_batch uuid default null, p_note text default null)
returns uuid language plpgsql security definer set search_path = public, meta, data, activity as $$
declare cols text[] := meta.writable_columns(p_object, p_values, true); new_id uuid;
begin
  perform public.set_actor(p_source, p_actor, p_batch, p_note);
  if cardinality(cols) = 0 then
    execute format('insert into data.%I default values returning id', p_object) into new_id;
  else
    execute format('insert into data.%1$I (%2$s) select %2$s from jsonb_populate_record(null::data.%1$I, $1) returning id', p_object, meta.col_list(cols))
      into new_id using p_values;
  end if;
  return new_id;
end $$;

-- Last write wins. p_version (optional): refuse the write if the record changed since it was read.
create or replace function public.update_record(
  p_object text, p_id uuid, p_values jsonb, p_source text, p_actor text, p_batch uuid default null,
  p_version int default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare cols text[] := meta.writable_columns(p_object, p_values, false); cur int; who text; rec jsonb;
begin
  perform public.set_actor(p_source, p_actor, p_batch, p_note);
  execute format('select version, updated_by_name from data.%I where id = $1 for update', p_object) into cur, who using p_id;
  if cur is null then raise exception 'No % with id %.', p_object, p_id using errcode = 'P0002'; end if;
  if p_version is not null and p_version <> cur then
    raise exception 'This record was changed by % since you opened it. Reload and try again.', who using errcode = '40001';
  end if;
  if cardinality(cols) > 0 then
    execute format('update data.%1$I t set (%2$s) = (select %2$s from jsonb_populate_record(t, $1)) where t.id = $2', p_object, meta.col_list(cols))
      using p_values, p_id;
  end if;
  execute format('select to_jsonb(t) - ''search'' from data.%I t where t.id = $1', p_object) into rec using p_id;
  return rec;
end $$;

-- Bulk write for agents, the radar and loads: a row with an existing id is updated, any other row is created.
create or replace function public.upsert_records(p_object text, p_rows jsonb, p_source text, p_actor text, p_batch uuid default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare r jsonb; created int := 0; updated int := 0; hit boolean; ids uuid[] := '{}'; rid uuid;
begin
  for r in select * from jsonb_array_elements(p_rows) loop
    hit := false;
    if r ? 'id' and r ->> 'id' is not null then
      execute format('select exists (select 1 from data.%I where id = $1)', p_object) into hit using (r ->> 'id')::uuid;
    end if;
    if hit then
      perform public.update_record(p_object, (r ->> 'id')::uuid, r - 'id', p_source, p_actor, p_batch, null, p_note);
      updated := updated + 1; ids := ids || (r ->> 'id')::uuid;
    else
      rid := public.create_record(p_object, r, p_source, p_actor, p_batch, p_note);
      created := created + 1; ids := ids || rid;
    end if;
  end loop;
  return jsonb_build_object('created', created, 'updated', updated, 'ids', to_jsonb(ids));
end $$;

create or replace function public.delete_record(p_object text, p_id uuid, p_source text, p_actor text, p_note text default null)
returns void language plpgsql security definer set search_path = public, meta, data, activity as $$
begin
  perform public.update_record(p_object, p_id, jsonb_build_object('deleted_at', now()), p_source, p_actor, null, null, p_note);
end $$;

create or replace function public.restore_record(p_object text, p_id uuid, p_source text, p_actor text, p_note text default null)
returns void language plpgsql security definer set search_path = public, meta, data, activity as $$
begin
  perform public.update_record(p_object, p_id, jsonb_build_object('deleted_at', null), p_source, p_actor, null, null, p_note);
end $$;

-- ───────────────────────── suggestions (only when someone adds one on purpose) ─────────────────────────
create or replace function public.suggest(
  p_object text, p_id uuid, p_field text, p_value jsonb, p_reason text, p_source text, p_actor text, p_batch uuid default null)
returns uuid language plpgsql security definer set search_path = public, meta, data, activity as $$
declare sid uuid; cur jsonb;
begin
  perform meta.field_row(p_object, p_field);
  execute format('select to_jsonb(t) -> %L from data.%I t where t.id = $1', p_field, p_object) into cur using p_id;
  insert into activity.suggestion (object, record_id, field, proposed, current_value, reason, actor_source, actor_name, batch_id)
  values (p_object, p_id, p_field, p_value, cur, p_reason, p_source, p_actor, p_batch) returning id into sid;
  insert into activity.activity (object, record_id, name, actor_source, actor_name, batch_id, diff, note)
  values (p_object, p_id, p_object || '.suggestion', p_source, p_actor, p_batch,
          jsonb_build_object(p_field, jsonb_build_object('before', cur, 'proposed', p_value)), p_reason);
  return sid;
end $$;

create or replace function public.accept_suggestion(p_id uuid, p_actor text, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare s activity.suggestion;
begin
  select * into s from activity.suggestion where id = p_id and status = 'open' for update;
  if s.id is null then raise exception 'This suggestion is not open any more.'; end if;
  perform public.update_record(s.object, s.record_id, jsonb_build_object(s.field, s.proposed), 'MANUAL', p_actor, null, null,
                               coalesce(p_note, 'Accepted the suggestion by ' || s.actor_name));
  update activity.suggestion set status = 'accepted', reviewed_by = p_actor, reviewed_at = now(), review_note = p_note where id = p_id;
  return jsonb_build_object('object', s.object, 'record_id', s.record_id, 'field', s.field);
end $$;

create or replace function public.dismiss_suggestion(p_id uuid, p_actor text, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare s activity.suggestion;
begin
  update activity.suggestion set status = 'dismissed', reviewed_by = p_actor, reviewed_at = now(), review_note = p_note
  where id = p_id and status = 'open' returning * into s;
  if s.id is null then raise exception 'This suggestion is not open any more.'; end if;
  insert into activity.activity (object, record_id, name, actor_source, actor_name, diff, note)
  values (s.object, s.record_id, s.object || '.suggestion_dismissed', 'MANUAL', p_actor,
          jsonb_build_object(s.field, jsonb_build_object('proposed', s.proposed)), p_note);
  return jsonb_build_object('object', s.object, 'record_id', s.record_id, 'field', s.field);
end $$;

-- ───────────────────────── undo a whole batch ─────────────────────────
-- Records the batch created are deleted (restorable); fields it changed go back to their value before, unless changed again since.
create or replace function public.undo_batch(p_batch uuid, p_actor text)
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare a record; k text; removed int := 0; reverted int := 0; kept int := 0; cur jsonb;
begin
  if not exists (select 1 from activity.batch where id = p_batch and undone_at is null) then raise exception 'No such batch, or it is already undone.'; end if;
  for a in select * from activity.activity where batch_id = p_batch and name ~ '\.(created|updated|deleted)$' order by id desc loop
    if a.name like '%.created' then
      perform public.delete_record(a.object, a.record_id, 'SYSTEM', p_actor, 'Undo of batch');
      removed := removed + 1;
    elsif a.name like '%.deleted' then
      perform public.restore_record(a.object, a.record_id, 'SYSTEM', p_actor, 'Undo of batch');
      reverted := reverted + 1;
    else
      for k in select jsonb_object_keys(a.diff) loop
        execute format('select to_jsonb(t) -> %L from data.%I t where t.id = $1', k, a.object) into cur using a.record_id;
        if cur is not distinct from (a.diff -> k -> 'after') then
          perform public.update_record(a.object, a.record_id, jsonb_build_object(k, a.diff -> k -> 'before'), 'SYSTEM', p_actor, null, null, 'Undo of batch');
          reverted := reverted + 1;
        else
          kept := kept + 1;     -- someone changed it again after the batch: leave their value
        end if;
      end loop;
    end if;
  end loop;
  update activity.suggestion set status = 'dismissed', reviewed_by = p_actor, reviewed_at = now(), review_note = 'Batch undone'
  where batch_id = p_batch and status = 'open';
  update activity.batch set undone_at = now(), undone_by = p_actor where id = p_batch;
  return jsonb_build_object('records_removed', removed, 'changes_reverted', reverted, 'changed_since_and_kept', kept);
end $$;

-- ───────────────────────── access ─────────────────────────
-- Nothing for anon or signed-in web users of this project: only the service role (the app's server and agents' keys).
revoke all on schema meta, data, activity from anon, authenticated;
grant usage on schema meta, data, activity to service_role;
grant select on all tables in schema meta, activity to service_role;
alter default privileges in schema data grant select on tables to service_role;
do $$ declare fn record; begin
  for fn in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and pg_get_userbyid(p.proowner) = current_user loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn.sig);
    execute format('grant execute on function %s to service_role', fn.sig);
  end loop;
end $$;
