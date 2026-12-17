-- Events database, core layer (17 Dec 2026). Modelled on Twenty CRM's database:
--   meta.*      what exists: objects, fields, saved views (Twenty's "core" metadata)
--   data.*      one real table per object, one real column per field (Twenty's workspace schema)
--   activity.*  the activity log per record, suggestions, batches (Twenty's timelineActivity)
-- Like Twenty, the last write wins: a person, an agent or the radar may change any value.
-- One addition to Twenty's model: activity is written by triggers, so every write from any path
-- (app, agent, radar, plain SQL) is in the history with who made it and how.
-- Suggestions exist only when someone adds one on purpose with suggest() (e.g. an AI verdict to accept or dismiss).

create schema if not exists meta;
create schema if not exists data;
create schema if not exists activity;

-- ───────────────────────── actor (who is writing, and how) ─────────────────────────
create or replace function meta.actor_source() returns text language sql stable as
$$ select coalesce(nullif(current_setting('app.actor_source', true), ''), 'API') $$;
create or replace function meta.actor_name() returns text language sql stable as
$$ select coalesce(nullif(current_setting('app.actor_name', true), ''), current_user::text) $$;
create or replace function meta.actor_batch() returns uuid language sql stable as
$$ select nullif(current_setting('app.actor_batch', true), '')::uuid $$;
create or replace function meta.actor_note() returns text language sql stable as
$$ select nullif(current_setting('app.actor_note', true), '') $$;
create or replace function meta.bypass() returns boolean language sql stable as
$$ select coalesce(current_setting('app.bypass', true), '') = 'on' $$;

-- Call first in a transaction that writes with plain SQL, so the activity log names who made the change. Without it the source is API.
create or replace function public.set_actor(p_source text, p_name text, p_batch uuid default null, p_note text default null)
returns void language plpgsql as $$
begin
  if p_source not in ('MANUAL', 'AI_ON_COMMAND', 'AGENT', 'RADAR', 'SYNC', 'IMPORT', 'SYSTEM', 'API') then
    raise exception 'Unknown source %. Use MANUAL, AI_ON_COMMAND, AGENT, RADAR, SYNC, IMPORT, SYSTEM or API.', p_source;
  end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'An actor name is required.'; end if;
  perform set_config('app.actor_source', p_source, true);
  perform set_config('app.actor_name', p_name, true);
  perform set_config('app.actor_batch', coalesce(p_batch::text, ''), true);
  perform set_config('app.actor_note', coalesce(p_note, ''), true);
end $$;

-- ───────────────────────── meta: objects, fields, views ─────────────────────────
create table meta.object (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name ~ '^[a-z][a-z0-9_]{0,40}$'),   -- the table name in data.*
  label_singular text not null,
  label_plural text not null,
  icon text,
  description text,
  label_field text not null default 'name',
  is_custom boolean not null default true,
  is_active boolean not null default true,
  position double precision not null default 0,
  created_at timestamptz not null default now()
);

create table meta.field (
  id uuid primary key default gen_random_uuid(),
  object_id uuid not null references meta.object(id),
  name text not null check (name ~ '^[a-z][a-z0-9_]{0,40}$'),          -- the column name
  label text not null,
  type text not null check (type in ('TEXT','RICH_TEXT','NUMBER','BOOLEAN','DATE','DATE_TIME','SELECT','MULTI_SELECT','LINK','RELATION','RATING')),
  description text,
  options jsonb not null default '[]',   -- SELECT / MULTI_SELECT: [{value, label, color, position}]
  relation_object text,                  -- RELATION: the target object name
  is_system boolean not null default false,
  is_active boolean not null default true,   -- false = retired (column and data kept)
  who_can_set text not null default 'both' check (who_can_set in ('people', 'automation', 'both')),
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  unique (object_id, name)
);

create table meta.view (
  id uuid primary key default gen_random_uuid(),
  object_id uuid not null references meta.object(id),
  name text not null,
  type text not null default 'table' check (type in ('table', 'kanban', 'calendar')),
  icon text,
  group_field_id uuid references meta.field(id),
  owner_name text,                       -- null = shared with everyone
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create table meta.view_field (
  id uuid primary key default gen_random_uuid(),
  view_id uuid not null references meta.view(id) on delete cascade,
  field_id uuid not null references meta.field(id),
  position double precision not null default 0,
  width int not null default 180,
  is_visible boolean not null default true,
  unique (view_id, field_id)
);
create table meta.view_filter (
  id uuid primary key default gen_random_uuid(),
  view_id uuid not null references meta.view(id) on delete cascade,
  field_id uuid not null references meta.field(id),
  operator text not null check (operator in ('eq','neq','contains','not_contains','is_empty','is_not_empty','gt','gte','lt','lte','in')),
  value jsonb
);
create table meta.view_sort (
  id uuid primary key default gen_random_uuid(),
  view_id uuid not null references meta.view(id) on delete cascade,
  field_id uuid not null references meta.field(id),
  direction text not null default 'asc' check (direction in ('asc', 'desc')),
  position double precision not null default 0
);

-- ───────────────────────── activity: batches, log, suggestions ─────────────────────────
create table activity.batch (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source text not null,
  actor_name text not null,
  brief text,
  created_at timestamptz not null default now(),
  undone_at timestamptz,
  undone_by text
);

create table activity.activity (
  id bigint generated always as identity primary key,
  object text not null,
  record_id uuid not null,
  name text not null,                    -- <object>.created | .updated | .deleted | .restored | .suggestion | .suggestion_accepted | .suggestion_dismissed
  happened_at timestamptz not null default clock_timestamp(),
  actor_source text not null,
  actor_name text not null,
  batch_id uuid references activity.batch(id),
  diff jsonb not null default '{}',      -- {field: {before, after}}
  note text
);
create index activity_record_idx on activity.activity (object, record_id, happened_at desc);
create index activity_batch_idx on activity.activity (batch_id) where batch_id is not null;

create table activity.suggestion (
  id uuid primary key default gen_random_uuid(),
  object text not null,
  record_id uuid not null,
  field text not null,
  proposed jsonb,
  current_value jsonb,
  reason text,
  actor_source text not null,
  actor_name text not null,
  batch_id uuid references activity.batch(id),
  status text not null default 'open' check (status in ('open', 'accepted', 'dismissed')),
  created_at timestamptz not null default clock_timestamp(),
  reviewed_by text,
  reviewed_at timestamptz,
  review_note text
);
create index suggestion_record_idx on activity.suggestion (object, record_id, status);

alter table meta.object enable row level security;
alter table meta.field enable row level security;
alter table meta.view enable row level security;
alter table meta.view_field enable row level security;
alter table meta.view_filter enable row level security;
alter table meta.view_sort enable row level security;
alter table activity.batch enable row level security;
alter table activity.activity enable row level security;
alter table activity.suggestion enable row level security;

-- ───────────────────────── triggers on every data table ─────────────────────────
create or replace function meta.system_columns() returns text[] language sql immutable as
$$ select array['id','created_at','updated_at','deleted_at','created_by_source','created_by_name','created_by_batch',
                'updated_by_source','updated_by_name','updated_by_batch','version','search'] $$;

create or replace function meta.tg_before() returns trigger language plpgsql as $$
declare
  obj text := tg_table_name;
  src text := meta.actor_source();
  nm text := meta.actor_name();
  b uuid := meta.actor_batch();
  newj jsonb; f record; v jsonb;
begin
  if tg_op = 'INSERT' then
    new.id := coalesce(new.id, gen_random_uuid());
    new.created_at := coalesce(new.created_at, now());
    new.updated_at := new.created_at;
    new.created_by_source := src; new.created_by_name := nm; new.created_by_batch := b;
    new.updated_by_source := src; new.updated_by_name := nm; new.updated_by_batch := b;
    new.version := 1;
  else
    new.id := old.id;
    new.created_at := old.created_at; new.created_by_source := old.created_by_source;
    new.created_by_name := old.created_by_name; new.created_by_batch := old.created_by_batch;
    if (to_jsonb(new) - meta.system_columns()) is distinct from (to_jsonb(old) - meta.system_columns())
       or new.deleted_at is distinct from old.deleted_at then
      new.updated_at := now(); new.updated_by_source := src; new.updated_by_name := nm; new.updated_by_batch := b;
      new.version := old.version + 1;
    else
      new.updated_at := old.updated_at; new.updated_by_source := old.updated_by_source;
      new.updated_by_name := old.updated_by_name; new.updated_by_batch := old.updated_by_batch;
      new.version := old.version;
    end if;
  end if;

  -- SELECT fields take only their listed options
  newj := to_jsonb(new);
  for f in select fl.name, fl.type, fl.options from meta.field fl join meta.object o on o.id = fl.object_id
            where o.name = obj and fl.type in ('SELECT', 'MULTI_SELECT') and fl.is_active loop
    v := newj -> f.name;
    if v is null or v = 'null'::jsonb then continue; end if;
    if f.type = 'SELECT' and not exists (select 1 from jsonb_array_elements(f.options) o where o ->> 'value' = v #>> '{}') then
      raise exception '"%" is not an option of %.%. Add the option first, or use one of: %', v #>> '{}', obj, f.name,
        (select string_agg(o ->> 'value', ', ') from jsonb_array_elements(f.options) o) using errcode = '22023';
    end if;
    if f.type = 'MULTI_SELECT' and exists (select 1 from jsonb_array_elements_text(v) x
        where not exists (select 1 from jsonb_array_elements(f.options) o where o ->> 'value' = x)) then
      raise exception 'A value in %.% is not one of its options.', obj, f.name using errcode = '22023';
    end if;
  end loop;

  new.search := to_tsvector('simple', coalesce((select string_agg(value #>> '{}', ' ') from jsonb_each(newj)
                 where jsonb_typeof(value) = 'string' and key <> all (meta.system_columns())), ''));
  return new;
end $$;

create or replace function meta.tg_after() returns trigger language plpgsql as $$
declare
  obj text := tg_table_name; oldj jsonb; newj jsonb; d jsonb := '{}'; k text; nm text;
begin
  if tg_op = 'DELETE' then
    if not meta.bypass() then
      raise exception 'Records are never hard-deleted. Use delete_record(), which can be restored.';
    end if;
    return old;
  end if;
  newj := to_jsonb(new);
  if tg_op = 'INSERT' then
    for k in select key from jsonb_each(newj) where value <> 'null'::jsonb and key <> all (meta.system_columns()) loop
      d := d || jsonb_build_object(k, jsonb_build_object('after', newj -> k));
    end loop;
    nm := obj || '.created';
  else
    oldj := to_jsonb(old);
    for k in select key from jsonb_each(newj) where key <> all (meta.system_columns()) and (newj -> key) is distinct from (oldj -> key) loop
      d := d || jsonb_build_object(k, jsonb_build_object('before', oldj -> k, 'after', newj -> k));
    end loop;
    if new.deleted_at is not null and old.deleted_at is null then nm := obj || '.deleted';
    elsif new.deleted_at is null and old.deleted_at is not null then nm := obj || '.restored';
    elsif d = '{}'::jsonb then return new;
    else nm := obj || '.updated';
    end if;
  end if;
  insert into activity.activity (object, record_id, name, actor_source, actor_name, batch_id, diff, note)
  values (obj, new.id, nm, meta.actor_source(), meta.actor_name(), meta.actor_batch(), d, meta.actor_note());
  return new;
end $$;

-- ───────────────────────── data model functions (objects, fields) ─────────────────────────
create or replace function meta.object_id(p_object text) returns uuid language plpgsql stable as $$
declare r uuid;
begin
  select id into r from meta.object where name = p_object and is_active;
  if r is null then raise exception 'No object named "%". Call describe() to see what exists.', p_object using errcode = '42P01'; end if;
  return r;
end $$;

create or replace function meta.field_row(p_object text, p_field text) returns meta.field language plpgsql stable as $$
declare r meta.field;
begin
  select f.* into r from meta.field f where f.object_id = meta.object_id(p_object) and f.name = p_field and f.is_active;
  if r.id is null then raise exception 'No field "%" on %. Call describe() to see the fields.', p_field, p_object using errcode = '42703'; end if;
  return r;
end $$;

create or replace function meta.pg_type(p_type text) returns text language sql immutable as $$
  select case p_type when 'TEXT' then 'text' when 'RICH_TEXT' then 'text' when 'NUMBER' then 'numeric' when 'BOOLEAN' then 'boolean'
    when 'DATE' then 'date' when 'DATE_TIME' then 'timestamptz' when 'SELECT' then 'text' when 'MULTI_SELECT' then 'text[]'
    when 'LINK' then 'text' when 'RELATION' then 'uuid' when 'RATING' then 'int' end $$;

create or replace function public.create_object(
  p_name text, p_label_singular text, p_label_plural text, p_description text default null, p_icon text default null, p_is_custom boolean default true)
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare oid uuid; pos double precision;
begin
  if p_name !~ '^[a-z][a-z0-9_]{0,40}$' then raise exception 'Object names are lower-case letters, digits and _ (got "%").', p_name; end if;
  if exists (select 1 from meta.object where name = p_name) then raise exception 'An object named "%" already exists.', p_name; end if;
  execute format($f$create table data.%I (
    id uuid primary key default gen_random_uuid(),
    name text,
    position double precision,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,
    created_by_source text, created_by_name text, created_by_batch uuid,
    updated_by_source text, updated_by_name text, updated_by_batch uuid,
    version int not null default 1,
    search tsvector)$f$, p_name);
  execute format('alter table data.%I enable row level security', p_name);
  execute format('create index %I on data.%I using gin (search)', p_name || '_search_idx', p_name);
  execute format('create index %I on data.%I (deleted_at)', p_name || '_deleted_idx', p_name);
  execute format('create trigger %I before insert or update on data.%I for each row execute function meta.tg_before()', p_name || '_before', p_name);
  execute format('create trigger %I after insert or update or delete on data.%I for each row execute function meta.tg_after()', p_name || '_after', p_name);
  select coalesce(max(position), 0) + 1 into pos from meta.object;
  insert into meta.object (name, label_singular, label_plural, description, icon, is_custom, position)
  values (p_name, p_label_singular, p_label_plural, p_description, p_icon, p_is_custom, pos) returning id into oid;
  insert into meta.field (object_id, name, label, type, is_system, position) values
    (oid, 'name', 'Name', 'TEXT', false, 0),
    (oid, 'created_at', 'Created', 'DATE_TIME', true, 9001),
    (oid, 'created_by_name', 'Created by', 'TEXT', true, 9002),
    (oid, 'updated_at', 'Last update', 'DATE_TIME', true, 9003),
    (oid, 'updated_by_name', 'Updated by', 'TEXT', true, 9004);
  -- every object starts with one table view holding all its fields, like Twenty's "All" view
  perform public.create_view(p_name, 'All ' || p_label_plural, 'table', null);
  return jsonb_build_object('object', p_name, 'id', oid);
end $$;

create or replace function public.create_field(
  p_object text, p_name text, p_label text, p_type text, p_options jsonb default '[]', p_relation_object text default null,
  p_description text default null, p_who_can_set text default 'both', p_view uuid default null)
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare oid uuid := meta.object_id(p_object); fid uuid; pos double precision; v record;
begin
  if p_name !~ '^[a-z][a-z0-9_]{0,40}$' then raise exception 'Field names are lower-case letters, digits and _ (got "%").', p_name; end if;
  if p_name = any (meta.system_columns()) or p_name = 'position' then raise exception '"%" is a reserved field name.', p_name; end if;
  if meta.pg_type(p_type) is null then raise exception 'Unknown field type %.', p_type; end if;
  if exists (select 1 from meta.field where object_id = oid and name = p_name) then
    raise exception 'A field named "%" already exists on % (it may be retired: use update_field_meta to bring it back).', p_name, p_object;
  end if;
  if p_type = 'RELATION' then
    perform meta.object_id(p_relation_object);
    execute format('alter table data.%I add column %I uuid references data.%I(id)', p_object, p_name, p_relation_object);
    execute format('create index %I on data.%I (%I)', p_object || '_' || p_name || '_idx', p_object, p_name);
  else
    execute format('alter table data.%I add column %I %s', p_object, p_name, meta.pg_type(p_type));
  end if;
  select coalesce(max(position), 0) + 1 into pos from meta.field where object_id = oid and not is_system;
  insert into meta.field (object_id, name, label, type, options, relation_object, description, who_can_set, position)
  values (oid, p_name, p_label, p_type, coalesce(p_options, '[]'), p_relation_object, p_description, p_who_can_set, pos) returning id into fid;
  -- show the new field in the view it was added from; in every other view of the object it starts hidden
  for v in select id from meta.view where object_id = oid and deleted_at is null loop
    insert into meta.view_field (view_id, field_id, position, is_visible)
    values (v.id, fid, (select coalesce(max(position), 0) + 1 from meta.view_field where view_id = v.id), p_view is null or v.id = p_view);
  end loop;
  return jsonb_build_object('object', p_object, 'field', p_name, 'id', fid);
end $$;

-- Change a field's label, description, options or who can set it; retire it or bring it back. The column is never dropped.
create or replace function public.update_field_meta(p_object text, p_field text, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = public, meta, data, activity as $$
declare oid uuid := meta.object_id(p_object); r meta.field;
begin
  update meta.field set
    label = coalesce(p_patch ->> 'label', label),
    description = case when p_patch ? 'description' then p_patch ->> 'description' else description end,
    options = coalesce(p_patch -> 'options', options),
    who_can_set = coalesce(p_patch ->> 'who_can_set', who_can_set),
    is_active = coalesce((p_patch ->> 'is_active')::boolean, is_active)
  where object_id = oid and name = p_field and not is_system returning * into r;
  if r.id is null then raise exception 'No editable field "%" on %.', p_field, p_object; end if;
  return to_jsonb(r);
end $$;

create or replace function public.retire_field(p_object text, p_field text) returns jsonb language sql security definer
set search_path = public, meta, data, activity as
$$ select public.update_field_meta(p_object, p_field, '{"is_active": false}') $$;

-- ───────────────────────── views (saved, as data) ─────────────────────────
-- p_config: {fields: [{name, width?, visible?}], filters: [{field, operator, value?}], sorts: [{field, direction?}], group_by: field}
create or replace function meta.apply_view_config(p_view uuid, p_object text, p_config jsonb) returns void language plpgsql as $$
declare x jsonb; i int := 0; f meta.field;
begin
  if p_config ? 'fields' then
    delete from meta.view_field where view_id = p_view;
    for x in select * from jsonb_array_elements(p_config -> 'fields') loop
      f := meta.field_row(p_object, x ->> 'name'); i := i + 1;
      insert into meta.view_field (view_id, field_id, position, width, is_visible)
      values (p_view, f.id, i, coalesce((x ->> 'width')::int, 180), coalesce((x ->> 'visible')::boolean, true));
    end loop;
  end if;
  if p_config ? 'filters' then
    delete from meta.view_filter where view_id = p_view;
    for x in select * from jsonb_array_elements(p_config -> 'filters') loop
      f := meta.field_row(p_object, x ->> 'field');
      insert into meta.view_filter (view_id, field_id, operator, value) values (p_view, f.id, x ->> 'operator', x -> 'value');
    end loop;
  end if;
  if p_config ? 'sorts' then
    delete from meta.view_sort where view_id = p_view; i := 0;
    for x in select * from jsonb_array_elements(p_config -> 'sorts') loop
      f := meta.field_row(p_object, x ->> 'field'); i := i + 1;
      insert into meta.view_sort (view_id, field_id, direction, position) values (p_view, f.id, coalesce(x ->> 'direction', 'asc'), i);
    end loop;
  end if;
  if p_config ? 'group_by' then
    update meta.view set group_field_id = case when p_config ->> 'group_by' is null then null
      else (meta.field_row(p_object, p_config ->> 'group_by')).id end where id = p_view;
  end if;
end $$;

create or replace function public.create_view(p_object text, p_name text, p_type text default 'table', p_config jsonb default null, p_owner text default null)
returns uuid language plpgsql security definer set search_path = public, meta, data, activity as $$
declare oid uuid := meta.object_id(p_object); vid uuid;
begin
  insert into meta.view (object_id, name, type, owner_name, position)
  values (oid, p_name, p_type, p_owner, (select coalesce(max(position), 0) + 1 from meta.view where object_id = oid)) returning id into vid;
  if p_config is null or not (p_config ? 'fields') then
    insert into meta.view_field (view_id, field_id, position, is_visible)
    select vid, f.id, row_number() over (order by f.is_system, f.position), not f.is_system
    from meta.field f where f.object_id = oid and f.is_active;
  end if;
  if p_config is not null then perform meta.apply_view_config(vid, p_object, p_config); end if;
  return vid;
end $$;

create or replace function public.update_view(p_view uuid, p_patch jsonb)
returns uuid language plpgsql security definer set search_path = public, meta, data, activity as $$
declare obj text;
begin
  select o.name into obj from meta.view v join meta.object o on o.id = v.object_id where v.id = p_view and v.deleted_at is null;
  if obj is null then raise exception 'No such view.'; end if;
  update meta.view set name = coalesce(p_patch ->> 'name', name), type = coalesce(p_patch ->> 'type', type), updated_at = now() where id = p_view;
  perform meta.apply_view_config(p_view, obj, p_patch);
  return p_view;
end $$;

create or replace function public.delete_view(p_view uuid) returns void language sql security definer
set search_path = public, meta, data, activity as
$$ update meta.view set deleted_at = now() where id = p_view $$;

-- ───────────────────────── describe(): what exists ─────────────────────────
create or replace function public.describe() returns jsonb language plpgsql stable security definer
set search_path = public, meta, data, activity as $$
declare res jsonb := '[]'; o record; n bigint;
begin
  for o in select * from meta.object where is_active order by position loop
    execute format('select count(*) from data.%I where deleted_at is null', o.name) into n;
    res := res || jsonb_build_object(
      'name', o.name, 'label_singular', o.label_singular, 'label_plural', o.label_plural, 'icon', o.icon,
      'description', o.description, 'label_field', o.label_field, 'records', n,
      'fields', (select coalesce(jsonb_agg(jsonb_build_object('name', f.name, 'label', f.label, 'type', f.type, 'description', f.description,
                    'options', f.options, 'relation_object', f.relation_object, 'is_system', f.is_system, 'who_can_set', f.who_can_set)
                    order by f.is_system, f.position), '[]') from meta.field f where f.object_id = o.id and f.is_active),
      'views', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'name', v.name, 'type', v.type, 'owner', v.owner_name,
                    'group_by', (select name from meta.field where id = v.group_field_id),
                    'fields', (select coalesce(jsonb_agg(jsonb_build_object('name', f.name, 'width', vf.width, 'visible', vf.is_visible) order by vf.position), '[]')
                               from meta.view_field vf join meta.field f on f.id = vf.field_id and f.is_active where vf.view_id = v.id),
                    'filters', (select coalesce(jsonb_agg(jsonb_build_object('field', f.name, 'operator', x.operator, 'value', x.value)), '[]')
                                from meta.view_filter x join meta.field f on f.id = x.field_id where x.view_id = v.id),
                    'sorts', (select coalesce(jsonb_agg(jsonb_build_object('field', f.name, 'direction', x.direction) order by x.position), '[]')
                              from meta.view_sort x join meta.field f on f.id = x.field_id where x.view_id = v.id))
                    order by v.position), '[]') from meta.view v where v.object_id = o.id and v.deleted_at is null));
  end loop;
  return jsonb_build_object('objects', res,
    'sources', jsonb_build_array('MANUAL', 'AI_ON_COMMAND', 'AGENT', 'RADAR', 'SYNC', 'IMPORT', 'SYSTEM', 'API'),
    'rule', 'The last write wins. Every change is recorded in activity with its source and actor name: call set_actor() first, or use the write functions.');
end $$;
