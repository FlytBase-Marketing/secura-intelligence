-- S-local-124 (owner, 15 Dec 2026, approved): the Social Calendar.
-- Content pillars, post ideas per pillar, a post date / time / channels once the creative is made,
-- and the creative itself (images, video) in a private bucket. Plan only: nothing is sent anywhere
-- (posting through Buffer waits for its own owner decision). Nothing here is a fact, a claim or evidence.
-- Stage is derived, never stored: Posted if posted_at, else Creative made if creative_made_at, else Idea
-- (mirrors src/modules/social/rules/stage.ts). No hard deletes: posts and pillars are archived,
-- creative files are marked removed.

-- ---------------------------------------------------------------------------
-- Permission: the whole team plans posts.
-- ---------------------------------------------------------------------------
insert into public.role_permission (role, permission) values
  ('member', 'social.write'), ('approver', 'social.write'), ('admin', 'social.write')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.social_pillar (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  color text not null check (color in ('indigo', 'blue', 'teal', 'orange', 'purple', 'red', 'amber', 'green', 'cyan', 'pink', 'slate')),
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_by uuid references public.app_user (id),
  created_at timestamptz not null default now()
);
create unique index social_pillar_name_active_uq on public.social_pillar (lower(trim(name))) where archived_at is null;

create table public.social_post (
  id uuid primary key default gen_random_uuid(),
  pillar_id uuid not null references public.social_pillar (id),
  title text not null check (length(trim(title)) between 1 and 300),
  notes text check (notes is null or length(notes) <= 5000),
  owner_id uuid references public.app_user (id),
  channels text[] not null default '{}'
    check (channels <@ array['linkedin', 'x', 'instagram', 'facebook', 'youtube', 'tiktok']::text[]),
  post_date date,
  post_time time,
  creative_made_at timestamptz,
  posted_at timestamptz,
  archived_at timestamptz,
  created_by uuid references public.app_user (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint social_post_time_needs_date check (post_time is null or post_date is not null),
  constraint social_post_posted_has_creative check (posted_at is null or creative_made_at is not null)
);
create index social_post_pillar_idx on public.social_post (pillar_id) where archived_at is null;
create index social_post_date_idx on public.social_post (post_date) where archived_at is null;

create table public.social_post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.social_post (id),
  file_path text not null unique,
  file_name text not null check (length(file_name) between 1 and 200),
  file_type text not null check (file_type ~ '^(image|video)/[a-z0-9.+-]+$'),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  uploaded_by uuid references public.app_user (id),
  uploaded_at timestamptz not null default now(),
  removed_at timestamptz
);
create index social_post_media_post_idx on public.social_post_media (post_id) where removed_at is null;

-- ---------------------------------------------------------------------------
-- RLS: read with social.write; writes only through the RPCs below; nothing for anon.
-- ---------------------------------------------------------------------------
alter table public.social_pillar enable row level security;
alter table public.social_post enable row level security;
alter table public.social_post_media enable row level security;
revoke all on public.social_pillar, public.social_post, public.social_post_media from anon;
revoke insert, update, delete, truncate on public.social_pillar, public.social_post, public.social_post_media from authenticated;
grant select on public.social_pillar, public.social_post, public.social_post_media to authenticated;
create policy social_pillar_read on public.social_pillar for select to authenticated using ((select public.authorize('social.write')));
create policy social_post_read on public.social_post for select to authenticated using ((select public.authorize('social.write')));
create policy social_post_media_read on public.social_post_media for select to authenticated using ((select public.authorize('social.write')));

-- Creative files: our own work, never evidence. Private bucket; members read and add; nobody overwrites or deletes.
insert into storage.buckets (id, name, public) values ('social_media', 'social_media', false) on conflict (id) do nothing;
create policy social_media_read on storage.objects
  for select to authenticated
  using (bucket_id = 'social_media' and (select public.authorize('social.write')));
create policy social_media_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'social_media' and (select public.authorize('social.write')));

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------
create or replace function public.create_social_pillar(p_name text, p_color text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_name text := trim(coalesce(p_name, ''));
begin
  perform public.require_permission('social.write');
  if v_name = '' then
    raise exception 'a pillar needs a name' using errcode = '22023', hint = 'name';
  end if;
  if exists (select 1 from public.social_pillar where lower(trim(name)) = lower(v_name) and archived_at is null) then
    raise exception 'a pillar with this name exists' using errcode = '23505', hint = 'duplicate';
  end if;
  insert into public.social_pillar (name, color, sort_order, created_by)
  values (v_name, p_color, coalesce((select max(sort_order) + 1 from public.social_pillar), 0), (select auth.uid()))
  returning id into v_id;
  perform public.write_audit('social_pillar', v_id, null, null, jsonb_build_object('name', v_name, 'color', p_color), 'ui', null, null);
  return v_id;
end;
$$;

-- null = unchanged. p_archived true archives the pillar (its posts stay), false brings it back.
create or replace function public.update_social_pillar(p_id uuid, p_name text default null, p_color text default null, p_archived boolean default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_name text := nullif(trim(coalesce(p_name, '')), '');
begin
  perform public.require_permission('social.write');
  select jsonb_build_object('name', name, 'color', color, 'archived', archived_at is not null)
    into v_old from public.social_pillar where id = p_id for update;
  if v_old is null then
    raise exception 'pillar not found' using errcode = 'P0002';
  end if;
  if v_name is not null and exists (
    select 1 from public.social_pillar where lower(trim(name)) = lower(v_name) and archived_at is null and id <> p_id
  ) then
    raise exception 'a pillar with this name exists' using errcode = '23505', hint = 'duplicate';
  end if;
  update public.social_pillar
     set name = coalesce(v_name, name),
         color = coalesce(p_color, color),
         archived_at = case when p_archived is null then archived_at when p_archived then coalesce(archived_at, now()) else null end
   where id = p_id;
  perform public.write_audit('social_pillar', p_id, null, v_old,
    jsonb_build_object('name', coalesce(v_name, v_old->>'name'), 'color', coalesce(p_color, v_old->>'color'), 'archived', coalesce(p_archived, (v_old->>'archived')::boolean)),
    'ui', null, null);
end;
$$;

create or replace function public.create_social_post(p_pillar_id uuid, p_title text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_title text := trim(coalesce(p_title, ''));
begin
  perform public.require_permission('social.write');
  if v_title = '' then
    raise exception 'an idea needs a title' using errcode = '22023', hint = 'title';
  end if;
  if not exists (select 1 from public.social_pillar where id = p_pillar_id and archived_at is null) then
    raise exception 'pillar not found' using errcode = 'P0002';
  end if;
  insert into public.social_post (pillar_id, title, created_by)
  values (p_pillar_id, v_title, (select auth.uid()))
  returning id into v_id;
  perform public.write_audit('social_post', v_id, null, null, jsonb_build_object('pillar_id', p_pillar_id, 'title', v_title), 'ui', null, null);
  return v_id;
end;
$$;

-- Saves every editable field as sent (the dialog sends all of them): empty notes clears, null owner = not picked up.
create or replace function public.update_social_post(
  p_id uuid,
  p_pillar_id uuid,
  p_title text,
  p_notes text,
  p_owner_id uuid,
  p_channels text[],
  p_post_date date,
  p_post_time time
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_title text := trim(coalesce(p_title, ''));
begin
  perform public.require_permission('social.write');
  if v_title = '' then
    raise exception 'an idea needs a title' using errcode = '22023', hint = 'title';
  end if;
  if p_post_time is not null and p_post_date is null then
    raise exception 'a time needs a date' using errcode = '22023', hint = 'time';
  end if;
  if not exists (select 1 from public.social_pillar where id = p_pillar_id) then
    raise exception 'pillar not found' using errcode = 'P0002';
  end if;
  if p_owner_id is not null and not exists (select 1 from public.app_user where id = p_owner_id and active) then
    raise exception 'owner not found' using errcode = '22023', hint = 'owner';
  end if;
  select jsonb_build_object('pillar_id', pillar_id, 'title', title, 'notes', notes, 'owner_id', owner_id,
                            'channels', to_jsonb(channels), 'post_date', post_date, 'post_time', post_time)
    into v_old from public.social_post where id = p_id and archived_at is null for update;
  if v_old is null then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  update public.social_post
     set pillar_id = p_pillar_id,
         title = v_title,
         notes = nullif(trim(coalesce(p_notes, '')), ''),
         owner_id = p_owner_id,
         channels = (select coalesce(array_agg(distinct c order by c), '{}') from unnest(coalesce(p_channels, '{}')) c),
         post_date = p_post_date,
         post_time = p_post_time,
         updated_at = now()
   where id = p_id
  returning jsonb_build_object('pillar_id', pillar_id, 'title', title, 'notes', notes, 'owner_id', owner_id,
                               'channels', to_jsonb(channels), 'post_date', post_date, 'post_time', post_time)
    into v_new;
  if v_new is distinct from v_old then
    perform public.write_audit('social_post', p_id, null, v_old, v_new, 'ui', null, null);
  end if;
end;
$$;

-- Stage: idea | creative_made | posted. Posted with no date takes today's date so it shows on the calendar.
create or replace function public.set_social_post_stage(p_id uuid, p_stage text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  perform public.require_permission('social.write');
  if p_stage not in ('idea', 'creative_made', 'posted') then
    raise exception 'unknown stage' using errcode = '22023', hint = 'stage';
  end if;
  select case when posted_at is not null then 'posted' when creative_made_at is not null then 'creative_made' else 'idea' end
    into v_old from public.social_post where id = p_id and archived_at is null for update;
  if v_old is null then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  if v_old = p_stage then
    return;
  end if;
  update public.social_post
     set creative_made_at = case when p_stage = 'idea' then null else coalesce(creative_made_at, now()) end,
         posted_at = case when p_stage = 'posted' then coalesce(posted_at, now()) else null end,
         post_date = case when p_stage = 'posted' then coalesce(post_date, current_date) else post_date end,
         updated_at = now()
   where id = p_id;
  perform public.write_audit('social_post', p_id, 'stage', to_jsonb(v_old), to_jsonb(p_stage), 'ui', null, null);
end;
$$;

-- Pick up: the caller becomes the owner, only while nobody owns the idea.
create or replace function public.pick_up_social_post(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  perform public.require_permission('social.write');
  select owner_id into v_owner from public.social_post where id = p_id and archived_at is null for update;
  if not found then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  if v_owner is not null then
    raise exception 'someone already picked this up' using errcode = '22023', hint = 'taken';
  end if;
  update public.social_post set owner_id = (select auth.uid()), updated_at = now() where id = p_id;
  perform public.write_audit('social_post', p_id, 'owner_id', null, to_jsonb((select auth.uid())), 'ui', null, null);
end;
$$;

-- Archive (or bring back) an idea. Nothing is deleted.
create or replace function public.archive_social_post(p_id uuid, p_archived boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_permission('social.write');
  update public.social_post
     set archived_at = case when p_archived then coalesce(archived_at, now()) else null end, updated_at = now()
   where id = p_id;
  if not found then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('social_post', p_id, 'archived', null, to_jsonb(p_archived), 'ui', null, null);
end;
$$;

create or replace function public.attach_social_media(p_post_id uuid, p_file_path text, p_file_name text, p_file_type text, p_size_bytes bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform public.require_permission('social.write');
  if not exists (select 1 from public.social_post where id = p_post_id and archived_at is null) then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  if p_file_path is null or p_file_path not like p_post_id::text || '/%' then
    raise exception 'file path does not belong to this idea' using errcode = '22023', hint = 'path';
  end if;
  insert into public.social_post_media (post_id, file_path, file_name, file_type, size_bytes, uploaded_by)
  values (p_post_id, p_file_path, left(trim(p_file_name), 200), p_file_type, p_size_bytes, (select auth.uid()))
  on conflict (file_path) do update set removed_at = null
  returning id into v_id;
  perform public.write_audit('social_post_media', v_id, null, null, jsonb_build_object('post_id', p_post_id, 'file_name', p_file_name), 'ui', null, null);
  return v_id;
end;
$$;

create or replace function public.remove_social_media(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_permission('social.write');
  update public.social_post_media set removed_at = coalesce(removed_at, now()) where id = p_id;
  if not found then
    raise exception 'file not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('social_post_media', p_id, 'removed', null, to_jsonb(true), 'ui', null, null);
end;
$$;

revoke execute on function public.create_social_pillar(text, text) from public, anon;
revoke execute on function public.update_social_pillar(uuid, text, text, boolean) from public, anon;
revoke execute on function public.create_social_post(uuid, text) from public, anon;
revoke execute on function public.update_social_post(uuid, uuid, text, text, uuid, text[], date, time) from public, anon;
revoke execute on function public.set_social_post_stage(uuid, text) from public, anon;
revoke execute on function public.pick_up_social_post(uuid) from public, anon;
revoke execute on function public.archive_social_post(uuid, boolean) from public, anon;
revoke execute on function public.attach_social_media(uuid, text, text, text, bigint) from public, anon;
revoke execute on function public.remove_social_media(uuid) from public, anon;
grant execute on function public.create_social_pillar(text, text) to authenticated;
grant execute on function public.update_social_pillar(uuid, text, text, boolean) to authenticated;
grant execute on function public.create_social_post(uuid, text) to authenticated;
grant execute on function public.update_social_post(uuid, uuid, text, text, uuid, text[], date, time) to authenticated;
grant execute on function public.set_social_post_stage(uuid, text) to authenticated;
grant execute on function public.pick_up_social_post(uuid) to authenticated;
grant execute on function public.archive_social_post(uuid, boolean) to authenticated;
grant execute on function public.attach_social_media(uuid, text, text, text, bigint) to authenticated;
grant execute on function public.remove_social_media(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Seed: the five pillars the owner named (15 Dec 2026).
-- ---------------------------------------------------------------------------
insert into public.social_pillar (name, color, sort_order) values
  ('Data privacy', 'indigo', 0),
  ('Product features', 'blue', 1),
  ('Hardware', 'teal', 2),
  ('Events', 'orange', 3),
  ('Case studies', 'purple', 4);
