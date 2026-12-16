-- S-local-128 (owner decision 35, 17 Dec 2026, approved): posting slots on the Social Calendar.
-- A slot is a day and a content pillar: no idea, no time. Whether it is open is derived, never stored
-- (src/modules/social/rules/slots.ts): a pillar's slots on a day minus its posts that day with the creative made.
-- Adds only; no existing row changes. No hard deletes: a removed slot keeps its row.

create table public.social_slot (
  id uuid primary key default gen_random_uuid(),
  slot_date date not null,
  pillar_id uuid not null references public.social_pillar (id),
  created_by uuid references public.app_user (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  removed_at timestamptz
);
create index social_slot_date_idx on public.social_slot (slot_date) where removed_at is null;
create index social_slot_pillar_idx on public.social_slot (pillar_id) where removed_at is null;

alter table public.social_slot enable row level security;
revoke all on public.social_slot from anon;
revoke insert, update, delete, truncate on public.social_slot from authenticated;
grant select on public.social_slot to authenticated;
create policy social_slot_read on public.social_slot for select to authenticated using ((select public.authorize('social.write')));

-- p_slots: [{"date": "YYYY-MM-DD", "pillar_id": "<uuid>"}, …], 1 to 60, all or nothing. Returns how many were added.
create or replace function public.create_social_slots(p_slots jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_id uuid;
  v_pillar uuid;
  v_date date;
  v_count integer := 0;
begin
  perform public.require_permission('social.write');
  if p_slots is null or jsonb_typeof(p_slots) <> 'array' or jsonb_array_length(p_slots) not between 1 and 60 then
    raise exception 'between 1 and 60 slots at a time' using errcode = '22023', hint = 'slots';
  end if;
  for v_item in select * from jsonb_array_elements(p_slots) loop
    v_pillar := (v_item->>'pillar_id')::uuid;
    v_date := (v_item->>'date')::date;
    if v_date is null then
      raise exception 'a slot needs a date' using errcode = '22023', hint = 'slots';
    end if;
    if not exists (select 1 from public.social_pillar where id = v_pillar and archived_at is null) then
      raise exception 'pillar not found' using errcode = 'P0002';
    end if;
    insert into public.social_slot (slot_date, pillar_id, created_by)
    values (v_date, v_pillar, (select auth.uid()))
    returning id into v_id;
    perform public.write_audit('social_slot', v_id, null, null, jsonb_build_object('slot_date', v_date, 'pillar_id', v_pillar), 'ui', null, null);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

create or replace function public.update_social_slot(p_id uuid, p_slot_date date, p_pillar_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb := jsonb_build_object('slot_date', p_slot_date, 'pillar_id', p_pillar_id);
begin
  perform public.require_permission('social.write');
  if p_slot_date is null then
    raise exception 'a slot needs a date' using errcode = '22023', hint = 'slots';
  end if;
  if not exists (select 1 from public.social_pillar where id = p_pillar_id and archived_at is null) then
    raise exception 'pillar not found' using errcode = 'P0002';
  end if;
  select jsonb_build_object('slot_date', slot_date, 'pillar_id', pillar_id)
    into v_old from public.social_slot where id = p_id and removed_at is null for update;
  if v_old is null then
    raise exception 'slot not found' using errcode = 'P0002';
  end if;
  if v_new = v_old then
    return;
  end if;
  update public.social_slot set slot_date = p_slot_date, pillar_id = p_pillar_id, updated_at = now() where id = p_id;
  perform public.write_audit('social_slot', p_id, null, v_old, v_new, 'ui', null, null);
end;
$$;

create or replace function public.remove_social_slot(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_permission('social.write');
  update public.social_slot set removed_at = now(), updated_at = now() where id = p_id and removed_at is null;
  if not found then
    raise exception 'slot not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('social_slot', p_id, 'removed', null, to_jsonb(true), 'ui', null, null);
end;
$$;

revoke execute on function public.create_social_slots(jsonb) from public, anon;
revoke execute on function public.update_social_slot(uuid, date, uuid) from public, anon;
revoke execute on function public.remove_social_slot(uuid) from public, anon;
grant execute on function public.create_social_slots(jsonb) to authenticated;
grant execute on function public.update_social_slot(uuid, date, uuid) to authenticated;
grant execute on function public.remove_social_slot(uuid) to authenticated;
