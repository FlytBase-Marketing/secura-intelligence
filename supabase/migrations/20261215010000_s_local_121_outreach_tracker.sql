-- S-local-121 (owner decision 32, 27 Nov 2026; approved with the O1 plan; build resumed by the owner 14 Dec 2026):
-- the outreach tracker, built into the app. The stand-alone tracker (~/.openclaw/workspace/outreach-tracker,
-- 14 migrations) in its final state, on the app's accounts (account) and contacts (person).
--
-- Also undoes the first attempt, which reached dev on 25 Nov 2026 from branch feat/outreach-workflow
-- (20261125100000 account_tag + reseller links + activity columns; 20261125110000 outreach_stage + board;
-- 20261125120000 grants) and S-local-116 (account_activity). Their rows move into the tracker first:
--   * account_activity (4 rows, 1 voided) -> outreach_touch, source 'ui'
--   * outreach_stage (3 accounts, stage 'sent') -> outreach_account
--   * account_tag (3 'prospect' tags, the same 3 accounts) -> nothing extra; tags are not part of the tracker
--   * account_relationship 'reseller_for' (0 rows) -> the value and its source column are removed
--
-- Rules: writes only through the RPCs below (outreach.write; the Auto-accept user is refused; write_audit with
-- source ui | ai_agent); RLS on every table; no hard deletes (touches are voided, steps cleared, routes ended,
-- accounts removed). Status, next step, cadence and coverage are pure TS (src/modules/outreach/rules/status.ts),
-- computed on read; nothing derived is stored. Timings live in rule_version 'outreach'.
-- Email content: only a 280-character snippet is stored on a touch (decision 32); bodies are read live from Gmail.

-- ===========================================================================
-- 0. Rule name 'outreach' (the S-local-68 pattern)
-- ===========================================================================
do $$
declare
  v_def text;
  v_vals text[];
begin
  -- Earlier migrations left the CHECK as a nested array literal; rebuild it flat: every name the old CHECK lists,
  -- every name in use, plus 'outreach'.
  select pg_get_constraintdef(oid) into v_def from pg_constraint where conname = 'rule_version_rule_check' and conrelid = 'public.rule_version'::regclass;
  select array_agg(distinct n order by n) into v_vals
    from (
      select m[1] as n from regexp_matches(v_def, '([a-z][a-z0-9_]+)', 'g') as m
      union select rule from public.rule_version
      union select 'outreach'
    ) x
   where n not in ('check', 'rule', 'any', 'text', 'array');
  if v_vals is null or array_length(v_vals, 1) < 20 then
    raise exception 'could not read rule_version_rule_check: %', v_def;
  end if;
  execute 'alter table public.rule_version drop constraint rule_version_rule_check';
  execute format('alter table public.rule_version add constraint rule_version_rule_check check (rule = any (%L::text[]))', v_vals);
end;
$$;

-- ===========================================================================
-- 1. Tables
-- ===========================================================================

-- One row per account in outreach. The outreach owner is account.owner_user_id (rule 9.11).
create table public.outreach_account (
  account_id uuid primary key references public.account (id),
  qualified_on date not null default current_date,
  notes text check (notes is null or char_length(notes) <= 2000),
  closed_reason text check (closed_reason in ('not_interested', 'no_response', 'not_a_fit', 'other')),
  close_note text check (close_note is null or char_length(close_note) <= 500),
  closed_at timestamptz,
  removed_at timestamptz,
  removed_reason text,
  added_by uuid references public.app_user (id),
  added_via text not null default 'ui' check (added_via in ('ui', 'ai_agent', 'import')),
  added_at timestamptz not null default now(),
  constraint outreach_account_closed_pair check ((closed_reason is null) = (closed_at is null)),
  constraint outreach_account_removed_reason check (removed_at is null or nullif(btrim(coalesce(removed_reason, '')), '') is not null)
);
comment on table public.outreach_account is 'S-local-121: an account in outreach (the tracker''s accounts). Owner = account.owner_user_id. Written only by outreach_* RPCs.';

-- Logged activity. account_id = who was contacted; about_account_ids = the accounts it also counts for
-- (a partner or vendor contacted about them); via_account_id = a partner now handles the conversation;
-- done_by_* = an account team member did it.
create table public.outreach_touch (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.account (id),
  person_id uuid references public.person (id),
  about_account_ids uuid[] not null default '{}',
  touched_on date not null,
  channel text not null check (channel in ('email', 'linkedin', 'call', 'meeting', 'event', 'other')),
  direction text not null default 'out' check (direction in ('out', 'in')),
  outcome text not null default 'no_reply' check (outcome in ('no_reply', 'replied', 'meeting_booked', 'bounced', 'not_interested')),
  event_name text check (event_name is null or char_length(event_name) <= 200),
  next_followup date,
  notes text check (notes is null or char_length(notes) <= 2000),
  actioned boolean not null default true,
  via_account_id uuid references public.account (id),
  done_by_user_id uuid references public.app_user (id),
  done_by_name text check (done_by_name is null or char_length(btrim(done_by_name)) between 1 and 80),
  gmail_thread_id text,
  gmail_message_id text,
  from_email text,
  from_name text,
  edited boolean not null default false,
  status text not null default 'logged' check (status in ('logged', 'voided')),
  void_reason text,
  voided_at timestamptz,
  source text not null default 'ui' check (source in ('ui', 'ai_agent', 'gmail', 'import')),
  logged_by uuid references public.app_user (id),
  created_at timestamptz not null default now(),
  constraint outreach_touch_void_reason check (status = 'logged' or nullif(btrim(coalesce(void_reason, '')), '') is not null),
  constraint outreach_touch_via_not_self check (via_account_id is null or via_account_id <> account_id),
  constraint outreach_touch_about_not_self check (not (account_id = any (about_account_ids)))
);
create unique index outreach_touch_gmail_message on public.outreach_touch (gmail_message_id) where status = 'logged' and gmail_message_id is not null;
create index outreach_touch_account_idx on public.outreach_touch (account_id, touched_on desc) where status = 'logged';
create index outreach_touch_about_idx on public.outreach_touch using gin (about_account_ids) where status = 'logged';
create index outreach_touch_person_idx on public.outreach_touch (person_id, touched_on desc) where status = 'logged' and person_id is not null;
create index outreach_touch_thread_idx on public.outreach_touch (gmail_thread_id) where gmail_thread_id is not null;
comment on table public.outreach_touch is 'S-local-121: logged outreach activity on any channel (the tracker''s touches). Never deleted: voided with a reason.';

-- A next step a person set; replaces the automatic follow-up date until done or cleared. One open step per account.
create table public.outreach_next_step (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.account (id),
  action text not null check (char_length(btrim(action)) between 1 and 300),
  due_on date not null,
  owner_user_id uuid references public.app_user (id),
  owner_name text check (owner_name is null or char_length(btrim(owner_name)) between 1 and 80),
  moved integer not null default 0 check (moved >= 0),
  done_at timestamptz,
  done_touch_id uuid references public.outreach_touch (id),
  cleared_at timestamptz,
  source text not null default 'ui' check (source in ('ui', 'ai_agent', 'import')),
  created_by uuid references public.app_user (id),
  created_at timestamptz not null default now(),
  constraint outreach_next_step_one_end check (done_at is null or cleared_at is null)
);
create unique index outreach_next_step_one_open on public.outreach_next_step (account_id) where done_at is null and cleared_at is null;
comment on table public.outreach_next_step is 'S-local-121: a next step a person set (the tracker''s next_steps). Kept after done/cleared for the on-time rate.';

-- A partner or vendor route to an account. Separate from account_relationship, which is evidence-based.
create table public.outreach_route (
  id uuid primary key default gen_random_uuid(),
  from_account_id uuid not null references public.account (id),
  to_account_id uuid not null references public.account (id),
  route_type text not null default 'works_with' check (route_type in ('reseller', 'works_with', 'integrator', 'partner')),
  source text check (source is null or char_length(source) <= 500),
  ended_at timestamptz,
  end_reason text,
  added_by uuid references public.app_user (id),
  added_via text not null default 'ui' check (added_via in ('ui', 'ai_agent', 'import')),
  created_at timestamptz not null default now(),
  constraint outreach_route_not_self check (from_account_id <> to_account_id)
);
create unique index outreach_route_one_open on public.outreach_route (from_account_id, to_account_id) where ended_at is null;
create index outreach_route_to_idx on public.outreach_route (to_account_id) where ended_at is null;
comment on table public.outreach_route is 'S-local-121: partner / vendor routes to an account (the tracker''s account_links).';

-- Contact fields person has no place for. Name, title, email and LinkedIn live on person / employment / person_email.
create table public.outreach_contact (
  person_id uuid primary key references public.person (id),
  work_phone text check (work_phone is null or char_length(work_phone) <= 40),
  notes text check (notes is null or char_length(notes) <= 2000),
  updated_by uuid references public.app_user (id),
  updated_at timestamptz not null default now()
);
comment on table public.outreach_contact is 'S-local-121: work phone and notes for a contact in outreach. Professional details only (NFR-4).';

-- Each person's own Gmail. The token is encrypted by the app (GMAIL_TOKEN_KEY) and is never readable by a client.
create table public.gmail_connection (
  user_id uuid primary key references public.app_user (id),
  email text not null,
  refresh_token_enc text,
  disconnected_at timestamptz,
  auto_pickup boolean not null default true,
  auto_since timestamptz not null default now(),
  last_pickup timestamptz,
  last_sync_at timestamptz,
  last_error text,
  connected_at timestamptz not null default now()
);
comment on table public.gmail_connection is 'S-local-121: a person''s Gmail connection. Written only by service-role RPCs (and gmail_set_auto_pickup). The token column is not granted to authenticated.';

-- A Gmail thread linked to an account. Unlinked threads are kept so auto-pickup never takes them again.
create table public.gmail_thread (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_user (id),
  gmail_thread_id text not null,
  account_id uuid not null references public.account (id),
  person_id uuid references public.person (id),
  about_account_ids uuid[] not null default '{}',
  via_account_id uuid references public.account (id),
  done_by_name text check (done_by_name is null or char_length(btrim(done_by_name)) between 1 and 80),
  subject text check (subject is null or char_length(subject) <= 300),
  auto boolean not null default false,
  status text not null default 'linked' check (status in ('linked', 'unlinked')),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, gmail_thread_id)
);
create index gmail_thread_account_idx on public.gmail_thread (account_id) where status = 'linked';
comment on table public.gmail_thread is 'S-local-121: a Gmail thread linked to an account in one person''s mailbox (the tracker''s gmail_threads + gmail_ignored).';

-- ===========================================================================
-- 2. RLS: read for outreach.write; no direct writes
-- ===========================================================================
alter table public.outreach_account enable row level security;
alter table public.outreach_touch enable row level security;
alter table public.outreach_next_step enable row level security;
alter table public.outreach_route enable row level security;
alter table public.outreach_contact enable row level security;
alter table public.gmail_connection enable row level security;
alter table public.gmail_thread enable row level security;

revoke all on public.outreach_account, public.outreach_touch, public.outreach_next_step, public.outreach_route,
  public.outreach_contact, public.gmail_connection, public.gmail_thread from anon, authenticated;

create policy outreach_account_read on public.outreach_account for select to authenticated using ((select public.authorize('outreach.write')));
create policy outreach_touch_read on public.outreach_touch for select to authenticated using ((select public.authorize('outreach.write')));
create policy outreach_next_step_read on public.outreach_next_step for select to authenticated using ((select public.authorize('outreach.write')));
create policy outreach_route_read on public.outreach_route for select to authenticated using ((select public.authorize('outreach.write')));
create policy outreach_contact_read on public.outreach_contact for select to authenticated using ((select public.authorize('outreach.write')));
create policy gmail_thread_read on public.gmail_thread for select to authenticated using ((select public.authorize('outreach.write')));
-- Each person sees only their own connection, and never the token (column grant below).
create policy gmail_connection_read_own on public.gmail_connection for select to authenticated
  using (user_id = (select auth.uid()) and (select public.authorize('outreach.write')));

grant select on public.outreach_account, public.outreach_touch, public.outreach_next_step, public.outreach_route,
  public.outreach_contact, public.gmail_thread to authenticated;
grant select (user_id, email, auto_pickup, auto_since, last_pickup, last_sync_at, last_error, connected_at, disconnected_at)
  on public.gmail_connection to authenticated;

-- ===========================================================================
-- 3. Helpers
-- ===========================================================================

-- Every outreach write: the permission, never the Auto-accept user, and a known source.
create or replace function public.outreach_guard(p_source text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_permission('outreach.write');
  if public.is_auto_accept_user() then
    raise exception 'the Auto-accept user does not write outreach' using errcode = '42501';
  end if;
  if p_source is null or p_source not in ('ui', 'ai_agent') then
    raise exception 'source must be ui or ai_agent' using errcode = '22023';
  end if;
end;
$$;
revoke execute on function public.outreach_guard(text) from public, anon, authenticated;

-- An account that exists and is not merged away (a merged id is followed to its winner).
create or replace function public.outreach_live_account(p_account_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_account_id;
  v_next uuid;
  v_hops integer := 0;
begin
  loop
    select merged_into_id into v_next from public.account where id = v_id;
    if not found then
      raise exception 'account not found' using errcode = 'P0002';
    end if;
    exit when v_next is null;
    v_id := v_next;
    v_hops := v_hops + 1;
    if v_hops > 10 then
      raise exception 'account merge chain too long' using errcode = 'P0001';
    end if;
  end loop;
  return v_id;
end;
$$;
revoke execute on function public.outreach_live_account(uuid) from public, anon, authenticated;

create or replace function public.outreach_live_person(p_person_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_person_id;
  v_next uuid;
  v_hops integer := 0;
begin
  if p_person_id is null then
    return null;
  end if;
  loop
    select merged_into_id into v_next from public.person where id = v_id;
    if not found then
      raise exception 'contact not found' using errcode = 'P0002';
    end if;
    exit when v_next is null;
    v_id := v_next;
    v_hops := v_hops + 1;
    if v_hops > 10 then
      raise exception 'contact merge chain too long' using errcode = 'P0001';
    end if;
  end loop;
  return v_id;
end;
$$;
revoke execute on function public.outreach_live_person(uuid) from public, anon, authenticated;

-- Insert the outreach row for an account if there is none (used by add and by logging on an untracked partner).
-- Returns true when a row was added or re-added.
create or replace function public.outreach_track_account(p_account_id uuid, p_qualified_on date, p_source text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.outreach_account;
  v_owner uuid;
begin
  select * into v_row from public.outreach_account where account_id = p_account_id for update;
  if found and v_row.removed_at is null then
    return false;
  end if;
  if found then
    update public.outreach_account
       set removed_at = null, removed_reason = null, closed_reason = null, close_note = null, closed_at = null,
           qualified_on = coalesce(p_qualified_on, current_date), added_by = (select auth.uid()), added_via = p_source, added_at = now()
     where account_id = p_account_id;
    perform public.write_audit('outreach_account', p_account_id, 'removed_at', to_jsonb(v_row.removed_at), 'null'::jsonb, p_source, 'added to outreach again', null);
  else
    insert into public.outreach_account (account_id, qualified_on, added_by, added_via)
    values (p_account_id, coalesce(p_qualified_on, current_date), (select auth.uid()), p_source);
    perform public.write_audit('outreach_account', p_account_id, 'added', null,
      jsonb_build_object('qualified_on', coalesce(p_qualified_on, current_date)), p_source, null, null);
  end if;
  -- The adder becomes the owner only when the account has none (rule 9.11; a set owner is never re-derived).
  select owner_user_id into v_owner from public.account where id = p_account_id for update;
  if v_owner is null and (select auth.uid()) is not null then
    update public.account set owner_user_id = (select auth.uid()) where id = p_account_id;
    perform public.write_audit('account', p_account_id, 'owner_user_id', null, to_jsonb((select auth.uid())), p_source, 'added to outreach', null);
  end if;
  return true;
end;
$$;
revoke execute on function public.outreach_track_account(uuid, date, text) from public, anon, authenticated;

-- ===========================================================================
-- 4. Accounts
-- ===========================================================================
create or replace function public.outreach_add_accounts(p_account_ids uuid[], p_qualified_on date default null, p_source text default 'ui')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_live uuid;
  v_n integer := 0;
begin
  perform public.outreach_guard(p_source);
  if p_account_ids is null or cardinality(p_account_ids) = 0 then
    raise exception 'no accounts given' using errcode = '22023';
  end if;
  if cardinality(p_account_ids) > 200 then
    raise exception 'at most 200 accounts at a time' using errcode = '22023';
  end if;
  if p_qualified_on is not null and p_qualified_on > current_date + 1 then
    raise exception 'qualified on must be today or earlier' using errcode = '22023';
  end if;
  foreach v_id in array p_account_ids loop
    v_live := public.outreach_live_account(v_id);
    if public.outreach_track_account(v_live, p_qualified_on, p_source) then
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end;
$$;

-- Edit qualified_on and notes. Keys not in p_fields stay as they are.
create or replace function public.outreach_update_account(p_account_id uuid, p_fields jsonb, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.outreach_account;
  v_q date;
  v_notes text;
begin
  perform public.outreach_guard(p_source);
  select * into v_old from public.outreach_account where account_id = p_account_id for update;
  if not found or v_old.removed_at is not null then
    raise exception 'account is not in outreach' using errcode = 'P0002';
  end if;
  v_q := case when p_fields ? 'qualified_on' then (p_fields ->> 'qualified_on')::date else v_old.qualified_on end;
  v_notes := case when p_fields ? 'notes' then nullif(btrim(coalesce(p_fields ->> 'notes', '')), '') else v_old.notes end;
  if v_q is null or v_q > current_date + 1 then
    raise exception 'qualified on must be a date, today or earlier' using errcode = '22023';
  end if;
  update public.outreach_account set qualified_on = v_q, notes = v_notes where account_id = p_account_id;
  perform public.write_audit('outreach_account', p_account_id, 'fields',
    jsonb_build_object('qualified_on', v_old.qualified_on, 'notes', v_old.notes),
    jsonb_build_object('qualified_on', v_q, 'notes', v_notes), p_source, null, null);
end;
$$;

create or replace function public.outreach_close_account(p_account_id uuid, p_reason text, p_note text default null, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.outreach_account;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  perform public.outreach_guard(p_source);
  if p_reason is null or p_reason not in ('not_interested', 'no_response', 'not_a_fit', 'other') then
    raise exception 'reason must be not_interested, no_response, not_a_fit or other' using errcode = '22023';
  end if;
  if p_reason = 'other' and v_note is null then
    raise exception 'a note is required when the reason is other' using errcode = '22023';
  end if;
  select * into v_old from public.outreach_account where account_id = p_account_id for update;
  if not found or v_old.removed_at is not null then
    raise exception 'account is not in outreach' using errcode = 'P0002';
  end if;
  update public.outreach_account set closed_reason = p_reason, close_note = v_note, closed_at = now() where account_id = p_account_id;
  -- An open next step ends with the account.
  update public.outreach_next_step set cleared_at = now() where account_id = p_account_id and done_at is null and cleared_at is null;
  perform public.write_audit('outreach_account', p_account_id, 'closed_reason', to_jsonb(v_old.closed_reason), to_jsonb(p_reason), p_source, v_note, null);
end;
$$;

create or replace function public.outreach_reopen_account(p_account_id uuid, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.outreach_account;
begin
  perform public.outreach_guard(p_source);
  select * into v_old from public.outreach_account where account_id = p_account_id for update;
  if not found or v_old.removed_at is not null then
    raise exception 'account is not in outreach' using errcode = 'P0002';
  end if;
  if v_old.closed_reason is null then
    return;
  end if;
  update public.outreach_account set closed_reason = null, close_note = null, closed_at = null where account_id = p_account_id;
  perform public.write_audit('outreach_account', p_account_id, 'closed_reason', to_jsonb(v_old.closed_reason), 'null'::jsonb, p_source, 'reopened', null);
end;
$$;

-- Take an account out of outreach. Its touches, steps and routes stay (history); it no longer shows in Outreach.
create or replace function public.outreach_remove_account(p_account_id uuid, p_reason text, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  perform public.outreach_guard(p_source);
  if v_reason is null then
    raise exception 'a reason is required' using errcode = '22023';
  end if;
  update public.outreach_account set removed_at = now(), removed_reason = v_reason
   where account_id = p_account_id and removed_at is null;
  if not found then
    raise exception 'account is not in outreach' using errcode = 'P0002';
  end if;
  update public.outreach_next_step set cleared_at = now() where account_id = p_account_id and done_at is null and cleared_at is null;
  perform public.write_audit('outreach_account', p_account_id, 'removed_at', null, to_jsonb(now()), p_source, v_reason, null);
end;
$$;

-- ===========================================================================
-- 5. Touches
-- ===========================================================================

-- Clean a list of "also counts for" accounts: live ids, no duplicates, never the contacted account itself.
create or replace function public.outreach_clean_about(p_ids uuid[], p_account_id uuid)
returns uuid[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_out uuid[] := '{}';
  v_id uuid;
  v_live uuid;
begin
  if p_ids is null then
    return v_out;
  end if;
  if cardinality(p_ids) > 50 then
    raise exception 'at most 50 accounts in also counts for' using errcode = '22023';
  end if;
  foreach v_id in array p_ids loop
    v_live := public.outreach_live_account(v_id);
    if v_live <> p_account_id and not (v_live = any (v_out)) then
      v_out := array_append(v_out, v_live);
    end if;
  end loop;
  return v_out;
end;
$$;
revoke execute on function public.outreach_clean_about(uuid[], uuid) from public, anon, authenticated;

-- Log a touch (p_id null) or edit one (p_id given: only the keys in p_fields change, and the row is marked edited,
-- so Gmail sync never overwrites it). Logging on an account not yet in outreach adds it (a partner or vendor
-- contacted for the first time); a removed account must be added again first.
create or replace function public.outreach_save_touch(p_id uuid, p_fields jsonb, p_source text default 'ui')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.outreach_touch;
  v_new public.outreach_touch;
  v_f jsonb := coalesce(p_fields, '{}'::jsonb);
  v_removed timestamptz;
  v_id uuid;
begin
  perform public.outreach_guard(p_source);
  if jsonb_typeof(v_f) <> 'object' then
    raise exception 'fields must be an object' using errcode = '22023';
  end if;

  if p_id is not null then
    select * into v_old from public.outreach_touch where id = p_id for update;
    if not found then
      raise exception 'activity not found' using errcode = 'P0002';
    end if;
    if v_old.status = 'voided' then
      raise exception 'a voided activity cannot be edited' using errcode = 'P0001';
    end if;
    v_new := v_old;
  else
    v_new.id := gen_random_uuid();
    v_new.direction := 'out';
    v_new.outcome := 'no_reply';
    v_new.about_account_ids := '{}';
    v_new.status := 'logged';
    v_new.edited := false;
    v_new.source := p_source;
    v_new.logged_by := (select auth.uid());
    v_new.created_at := now();
  end if;

  if v_f ? 'account_id' then v_new.account_id := public.outreach_live_account((v_f ->> 'account_id')::uuid); end if;
  if v_f ? 'person_id' then v_new.person_id := public.outreach_live_person(nullif(v_f ->> 'person_id', '')::uuid); end if;
  if v_f ? 'touched_on' then v_new.touched_on := (v_f ->> 'touched_on')::date; end if;
  if v_f ? 'channel' then v_new.channel := v_f ->> 'channel'; end if;
  if v_f ? 'direction' then v_new.direction := v_f ->> 'direction'; end if;
  if v_f ? 'outcome' then v_new.outcome := v_f ->> 'outcome'; end if;
  if v_f ? 'event_name' then v_new.event_name := nullif(btrim(coalesce(v_f ->> 'event_name', '')), ''); end if;
  if v_f ? 'next_followup' then v_new.next_followup := nullif(v_f ->> 'next_followup', '')::date; end if;
  if v_f ? 'notes' then v_new.notes := nullif(btrim(coalesce(v_f ->> 'notes', '')), ''); end if;
  if v_f ? 'via_account_id' then
    v_new.via_account_id := case when nullif(v_f ->> 'via_account_id', '') is null then null
                                 else public.outreach_live_account((v_f ->> 'via_account_id')::uuid) end;
  end if;
  if v_f ? 'done_by_user_id' then v_new.done_by_user_id := nullif(v_f ->> 'done_by_user_id', '')::uuid; end if;
  if v_f ? 'done_by_name' then v_new.done_by_name := nullif(btrim(coalesce(v_f ->> 'done_by_name', '')), ''); end if;
  if v_f ? 'gmail_thread_id' then v_new.gmail_thread_id := nullif(v_f ->> 'gmail_thread_id', ''); end if;
  if v_f ? 'gmail_message_id' then v_new.gmail_message_id := nullif(v_f ->> 'gmail_message_id', ''); end if;
  if v_f ? 'from_email' then v_new.from_email := nullif(lower(btrim(coalesce(v_f ->> 'from_email', ''))), ''); end if;
  if v_f ? 'from_name' then v_new.from_name := nullif(btrim(coalesce(v_f ->> 'from_name', '')), ''); end if;

  if v_new.account_id is null then
    raise exception 'account is required' using errcode = '22023';
  end if;
  if v_new.touched_on is null or v_new.touched_on > current_date + 1 then
    raise exception 'the date must be today or earlier' using errcode = '22023';
  end if;
  if v_new.channel is null or v_new.channel not in ('email', 'linkedin', 'call', 'meeting', 'event', 'other') then
    raise exception 'channel must be email, linkedin, call, meeting, event or other' using errcode = '22023';
  end if;
  if v_new.direction not in ('out', 'in') then
    raise exception 'direction must be out or in' using errcode = '22023';
  end if;
  if v_new.outcome not in ('no_reply', 'replied', 'meeting_booked', 'bounced', 'not_interested') then
    raise exception 'outcome must be no_reply, replied, meeting_booked, bounced or not_interested' using errcode = '22023';
  end if;
  if v_new.direction = 'in' then
    v_new.next_followup := null;
  end if;
  if v_new.done_by_user_id is not null and not exists (select 1 from public.app_user where id = v_new.done_by_user_id) then
    raise exception 'team member not found' using errcode = 'P0002';
  end if;
  if v_f ? 'about_account_ids' then
    v_new.about_account_ids := public.outreach_clean_about(
      array(select jsonb_array_elements_text(coalesce(v_f -> 'about_account_ids', '[]'::jsonb))::uuid), v_new.account_id);
  else
    v_new.about_account_ids := public.outreach_clean_about(v_new.about_account_ids, v_new.account_id);
  end if;
  if v_new.via_account_id = v_new.account_id then
    v_new.via_account_id := null;
  end if;
  -- A reply waits for someone until it is handled (the tracker: actioned = not a reply). Explicit value wins.
  if v_f ? 'actioned' then
    v_new.actioned := coalesce((v_f ->> 'actioned')::boolean, true);
  elsif p_id is null or (v_f ? 'direction' and v_new.direction is distinct from v_old.direction)
        or (v_f ? 'outcome' and v_new.outcome is distinct from v_old.outcome) then
    v_new.actioned := not (v_new.direction = 'in' or v_new.outcome in ('replied', 'meeting_booked', 'bounced'));
    if p_id is not null and v_new.direction is distinct from v_old.direction then
      v_new.actioned := true; -- the tracker: changing the direction by hand marks it handled
    end if;
  end if;

  -- The contacted account is in outreach (added now if it never was).
  select removed_at into v_removed from public.outreach_account where account_id = v_new.account_id;
  if found and v_removed is not null then
    raise exception 'this account was removed from outreach; add it again first' using errcode = 'P0001';
  end if;
  perform public.outreach_track_account(v_new.account_id, null, p_source);

  if p_id is null then
    insert into public.outreach_touch (id, account_id, person_id, about_account_ids, touched_on, channel, direction, outcome,
      event_name, next_followup, notes, actioned, via_account_id, done_by_user_id, done_by_name, gmail_thread_id,
      gmail_message_id, from_email, from_name, edited, status, source, logged_by, created_at)
    values (v_new.id, v_new.account_id, v_new.person_id, v_new.about_account_ids, v_new.touched_on, v_new.channel,
      v_new.direction, v_new.outcome, v_new.event_name, v_new.next_followup, v_new.notes, v_new.actioned,
      v_new.via_account_id, v_new.done_by_user_id, v_new.done_by_name, v_new.gmail_thread_id, v_new.gmail_message_id,
      v_new.from_email, v_new.from_name, false, 'logged', p_source, (select auth.uid()), now())
    returning id into v_id;
    perform public.write_audit('outreach_touch', v_id, 'logged', null,
      jsonb_build_object('account_id', v_new.account_id, 'person_id', v_new.person_id, 'channel', v_new.channel,
                         'direction', v_new.direction, 'outcome', v_new.outcome, 'touched_on', v_new.touched_on),
      p_source, null, null);
  else
    update public.outreach_touch set
      account_id = v_new.account_id, person_id = v_new.person_id, about_account_ids = v_new.about_account_ids,
      touched_on = v_new.touched_on, channel = v_new.channel, direction = v_new.direction, outcome = v_new.outcome,
      event_name = v_new.event_name, next_followup = v_new.next_followup, notes = v_new.notes, actioned = v_new.actioned,
      via_account_id = v_new.via_account_id, done_by_user_id = v_new.done_by_user_id, done_by_name = v_new.done_by_name,
      gmail_thread_id = v_new.gmail_thread_id, gmail_message_id = v_new.gmail_message_id,
      from_email = v_new.from_email, from_name = v_new.from_name, edited = true
     where id = p_id;
    v_id := p_id;
    perform public.write_audit('outreach_touch', p_id, 'edited', to_jsonb(v_old) - 'created_at', to_jsonb(v_new) - 'created_at', p_source, null, null);
  end if;
  return v_id;
end;
$$;

create or replace function public.outreach_void_touch(p_id uuid, p_reason text, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_old public.outreach_touch;
begin
  perform public.outreach_guard(p_source);
  if v_reason is null then
    raise exception 'a reason is required' using errcode = '22023';
  end if;
  select * into v_old from public.outreach_touch where id = p_id for update;
  if not found then
    raise exception 'activity not found' using errcode = 'P0002';
  end if;
  if v_old.status = 'voided' then
    return;
  end if;
  update public.outreach_touch set status = 'voided', void_reason = v_reason, voided_at = now() where id = p_id;
  perform public.write_audit('outreach_touch', p_id, 'status', to_jsonb(v_old.status), to_jsonb('voided'::text), p_source, v_reason, null);
end;
$$;

-- Mark every waiting reply of an account as handled (the tracker's "Mark handled").
create or replace function public.outreach_mark_handled(p_account_id uuid, p_source text default 'ui')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  perform public.outreach_guard(p_source);
  with done as (
    update public.outreach_touch t set actioned = true
     where t.status = 'logged' and not t.actioned
       and (t.account_id = p_account_id or p_account_id = any (t.about_account_ids))
    returning t.id
  )
  select count(*) into v_n from done;
  if v_n > 0 then
    perform public.write_audit('outreach_account', p_account_id, 'replies_handled', null, to_jsonb(v_n), p_source, null, null);
  end if;
  return v_n;
end;
$$;

-- ===========================================================================
-- 6. Next steps
-- ===========================================================================

-- Set the account's next step (replaces the open one; a later due date counts as moved).
create or replace function public.outreach_save_next_step(
  p_account_id uuid, p_action text, p_due_on date,
  p_owner_user_id uuid default null, p_owner_name text default null, p_source text default 'ui')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action text := nullif(btrim(coalesce(p_action, '')), '');
  v_name text := nullif(btrim(coalesce(p_owner_name, '')), '');
  v_acc public.outreach_account;
  v_old public.outreach_next_step;
  v_id uuid;
begin
  perform public.outreach_guard(p_source);
  if v_action is null or char_length(v_action) > 300 then
    raise exception 'the step needs an action of at most 300 characters' using errcode = '22023';
  end if;
  if p_due_on is null then
    raise exception 'the step needs a due date' using errcode = '22023';
  end if;
  if p_owner_user_id is not null and not exists (select 1 from public.app_user where id = p_owner_user_id) then
    raise exception 'owner not found' using errcode = 'P0002';
  end if;
  select * into v_acc from public.outreach_account where account_id = p_account_id;
  if not found or v_acc.removed_at is not null then
    raise exception 'account is not in outreach' using errcode = 'P0002';
  end if;
  if v_acc.closed_reason is not null then
    raise exception 'the account is closed; reopen it first' using errcode = 'P0001';
  end if;
  select * into v_old from public.outreach_next_step
   where account_id = p_account_id and done_at is null and cleared_at is null for update;
  if found then
    update public.outreach_next_step
       set action = v_action, due_on = p_due_on, owner_user_id = p_owner_user_id, owner_name = v_name,
           moved = v_old.moved + case when p_due_on > v_old.due_on then 1 else 0 end
     where id = v_old.id;
    v_id := v_old.id;
    perform public.write_audit('outreach_next_step', v_id, 'step',
      jsonb_build_object('action', v_old.action, 'due_on', v_old.due_on),
      jsonb_build_object('action', v_action, 'due_on', p_due_on), p_source, null, null);
  else
    insert into public.outreach_next_step (account_id, action, due_on, owner_user_id, owner_name, source, created_by)
    values (p_account_id, v_action, p_due_on, p_owner_user_id, v_name, p_source, (select auth.uid()))
    returning id into v_id;
    perform public.write_audit('outreach_next_step', v_id, 'step', null,
      jsonb_build_object('action', v_action, 'due_on', p_due_on), p_source, null, null);
  end if;
  return v_id;
end;
$$;

-- Finish the open step: done (optionally with the touch that did it) or clear (back to the automatic step).
create or replace function public.outreach_finish_next_step(p_account_id uuid, p_mode text, p_touch_id uuid default null, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.outreach_next_step;
begin
  perform public.outreach_guard(p_source);
  if p_mode is null or p_mode not in ('done', 'clear') then
    raise exception 'mode must be done or clear' using errcode = '22023';
  end if;
  select * into v_old from public.outreach_next_step
   where account_id = p_account_id and done_at is null and cleared_at is null for update;
  if not found then
    raise exception 'no open next step' using errcode = 'P0002';
  end if;
  if p_touch_id is not null and not exists (select 1 from public.outreach_touch where id = p_touch_id and status = 'logged') then
    raise exception 'activity not found' using errcode = 'P0002';
  end if;
  if p_mode = 'done' then
    update public.outreach_next_step set done_at = now(), done_touch_id = p_touch_id where id = v_old.id;
  else
    update public.outreach_next_step set cleared_at = now() where id = v_old.id;
  end if;
  perform public.write_audit('outreach_next_step', v_old.id, p_mode, null, to_jsonb(now()), p_source, null, null);
end;
$$;

-- ===========================================================================
-- 7. Routes (partners and vendors)
-- ===========================================================================
create or replace function public.outreach_save_route(
  p_from_account_id uuid, p_to_account_id uuid, p_route_type text default 'works_with', p_note text default null, p_source text default 'ui')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_from uuid;
  v_to uuid;
  v_old public.outreach_route;
  v_id uuid;
begin
  perform public.outreach_guard(p_source);
  if p_route_type is null or p_route_type not in ('reseller', 'works_with', 'integrator', 'partner') then
    raise exception 'type must be reseller, works_with, integrator or partner' using errcode = '22023';
  end if;
  v_from := public.outreach_live_account(p_from_account_id);
  v_to := public.outreach_live_account(p_to_account_id);
  if v_from = v_to then
    raise exception 'an account cannot be a route to itself' using errcode = '22023';
  end if;
  select * into v_old from public.outreach_route where from_account_id = v_from and to_account_id = v_to and ended_at is null for update;
  if found then
    update public.outreach_route set route_type = p_route_type, source = coalesce(nullif(btrim(coalesce(p_note, '')), ''), v_old.source)
     where id = v_old.id;
    v_id := v_old.id;
  else
    insert into public.outreach_route (from_account_id, to_account_id, route_type, source, added_by, added_via)
    values (v_from, v_to, p_route_type, nullif(btrim(coalesce(p_note, '')), ''), (select auth.uid()), p_source)
    returning id into v_id;
  end if;
  perform public.write_audit('outreach_route', v_id, 'route', null,
    jsonb_build_object('from', v_from, 'to', v_to, 'type', p_route_type), p_source, null, null);
  return v_id;
end;
$$;

create or replace function public.outreach_end_route(p_id uuid, p_reason text, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  perform public.outreach_guard(p_source);
  if v_reason is null then
    raise exception 'a reason is required' using errcode = '22023';
  end if;
  update public.outreach_route set ended_at = now(), end_reason = v_reason where id = p_id and ended_at is null;
  if not found then
    raise exception 'route not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('outreach_route', p_id, 'ended_at', null, to_jsonb(now()), p_source, v_reason, null);
end;
$$;

-- ===========================================================================
-- 8. Contacts
-- ===========================================================================
create or replace function public.outreach_save_contact_details(p_person_id uuid, p_work_phone text, p_notes text, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pid uuid;
  v_phone text := nullif(btrim(coalesce(p_work_phone, '')), '');
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
begin
  perform public.outreach_guard(p_source);
  v_pid := public.outreach_live_person(p_person_id);
  if v_pid is null then
    raise exception 'contact is required' using errcode = '22023';
  end if;
  if v_phone is not null and (char_length(v_phone) > 40 or v_phone !~ '^[0-9+()./ -]+$') then
    raise exception 'work phone: digits, spaces and + ( ) . / - only, at most 40 characters' using errcode = '22023';
  end if;
  insert into public.outreach_contact (person_id, work_phone, notes, updated_by, updated_at)
  values (v_pid, v_phone, v_notes, (select auth.uid()), now())
  on conflict (person_id) do update set work_phone = excluded.work_phone, notes = excluded.notes,
    updated_by = excluded.updated_by, updated_at = excluded.updated_at;
  perform public.write_audit('outreach_contact', v_pid, 'details', null,
    jsonb_build_object('work_phone', v_phone, 'notes', v_notes), p_source, null, null);
end;
$$;

-- ===========================================================================
-- 9. Gmail (a person's own threads; the connection itself is written by the server only)
-- ===========================================================================

-- Link a thread in the caller's mailbox to an account (re-linking an unlinked thread links it again).
create or replace function public.gmail_link_thread(p_gmail_thread_id text, p_fields jsonb, p_source text default 'ui')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_f jsonb := coalesce(p_fields, '{}'::jsonb);
  v_tid text := nullif(btrim(coalesce(p_gmail_thread_id, '')), '');
  v_acc uuid;
  v_via uuid;
  v_id uuid;
begin
  perform public.outreach_guard(p_source);
  if v_tid is null or v_tid !~ '^[0-9a-zA-Z_-]{6,64}$' then
    raise exception 'not a Gmail thread id' using errcode = '22023';
  end if;
  if (select auth.uid()) is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  v_acc := public.outreach_live_account((v_f ->> 'account_id')::uuid);
  v_via := case when nullif(v_f ->> 'via_account_id', '') is null then null
                else public.outreach_live_account((v_f ->> 'via_account_id')::uuid) end;
  perform public.outreach_track_account(v_acc, null, p_source);
  insert into public.gmail_thread (user_id, gmail_thread_id, account_id, person_id, about_account_ids, via_account_id,
    done_by_name, subject, auto, status)
  values ((select auth.uid()), v_tid, v_acc, public.outreach_live_person(nullif(v_f ->> 'person_id', '')::uuid),
    public.outreach_clean_about(array(select jsonb_array_elements_text(coalesce(v_f -> 'about_account_ids', '[]'::jsonb))::uuid), v_acc),
    nullif(v_via, v_acc), nullif(btrim(coalesce(v_f ->> 'done_by_name', '')), ''),
    left(nullif(btrim(coalesce(v_f ->> 'subject', '')), ''), 300), false, 'linked')
  on conflict (user_id, gmail_thread_id) do update set
    account_id = excluded.account_id, person_id = excluded.person_id, about_account_ids = excluded.about_account_ids,
    via_account_id = excluded.via_account_id, done_by_name = excluded.done_by_name,
    subject = coalesce(excluded.subject, public.gmail_thread.subject), auto = false, status = 'linked'
  returning id into v_id;
  perform public.write_audit('gmail_thread', v_id, 'linked', null, jsonb_build_object('account_id', v_acc), p_source, null, null);
  return v_id;
end;
$$;

-- Unlink: the thread is kept as unlinked (never auto-picked again) and its touches are voided. Nothing is deleted.
create or replace function public.gmail_unlink_thread(p_id uuid, p_reason text default null, p_source text default 'ui')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.gmail_thread;
  v_n integer;
  v_reason text := coalesce(nullif(btrim(coalesce(p_reason, '')), ''), 'email thread unlinked');
begin
  perform public.outreach_guard(p_source);
  select * into v_row from public.gmail_thread where id = p_id for update;
  if not found then
    raise exception 'thread not found' using errcode = 'P0002';
  end if;
  if v_row.user_id <> (select auth.uid()) then
    raise exception 'only the mailbox owner can unlink this thread' using errcode = '42501';
  end if;
  update public.gmail_thread set status = 'unlinked' where id = p_id;
  with v as (
    update public.outreach_touch set status = 'voided', void_reason = v_reason, voided_at = now()
     where gmail_thread_id = v_row.gmail_thread_id and status = 'logged'
    returning id
  )
  select count(*) into v_n from v;
  perform public.write_audit('gmail_thread', p_id, 'status', to_jsonb(v_row.status), to_jsonb('unlinked'::text), p_source,
    v_reason || ' (' || v_n || ' activities voided)', null);
  return v_n;
end;
$$;

-- The caller's own auto-pickup switch.
create or replace function public.gmail_set_auto_pickup(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.outreach_guard('ui');
  update public.gmail_connection set auto_pickup = coalesce(p_on, false),
    auto_since = case when coalesce(p_on, false) and not auto_pickup then now() else auto_since end
   where user_id = (select auth.uid());
  if not found then
    raise exception 'connect Gmail first' using errcode = 'P0002';
  end if;
  perform public.write_audit('gmail_connection', (select auth.uid()), 'auto_pickup', null, to_jsonb(coalesce(p_on, false)), 'ui', null, null);
end;
$$;

-- Service role only (the OAuth callback and the sync job).
create or replace function public.gmail_save_connection(p_user_id uuid, p_email text, p_refresh_token_enc text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null or nullif(btrim(coalesce(p_email, '')), '') is null or nullif(p_refresh_token_enc, '') is null then
    raise exception 'user, email and token are required' using errcode = '22023';
  end if;
  insert into public.gmail_connection (user_id, email, refresh_token_enc, connected_at, last_error)
  values (p_user_id, lower(btrim(p_email)), p_refresh_token_enc, now(), null)
  on conflict (user_id) do update set email = excluded.email, refresh_token_enc = excluded.refresh_token_enc,
    connected_at = excluded.connected_at, last_error = null, disconnected_at = null;
  insert into public.audit_log (entity_table, entity_id, field, new_value, actor_user_id, actor_source, reason)
  values ('gmail_connection', p_user_id, 'connected', to_jsonb(lower(btrim(p_email))), p_user_id, 'ui', null);
end;
$$;

create or replace function public.gmail_disconnect(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  -- The token is wiped; the row stays (no hard deletes). Threads and touches stay.
  update public.gmail_connection set refresh_token_enc = null, disconnected_at = now()
   where user_id = p_user_id and refresh_token_enc is not null
  returning email into v_email;
  if v_email is not null then
    insert into public.audit_log (entity_table, entity_id, field, old_value, actor_user_id, actor_source, reason)
    values ('gmail_connection', p_user_id, 'connected', to_jsonb(v_email), p_user_id, 'ui', 'disconnected');
  end if;
end;
$$;

-- Add a synced thread's messages as touches. Safe to run twice: keyed on gmail_message_id; a message whose touch a
-- person edited or voided is never written again. p_messages: [{gmail_message_id, touched_on, direction, from_email,
-- from_name, snippet, outcome}]. Returns the number of touches added.
create or replace function public.gmail_sync_thread(p_thread_id uuid, p_messages jsonb, p_subject text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_th public.gmail_thread;
  v_m jsonb;
  v_mid text;
  v_dir text;
  v_out text;
  v_n integer := 0;
  v_id uuid;
begin
  select * into v_th from public.gmail_thread where id = p_thread_id for update;
  if not found then
    raise exception 'thread not found' using errcode = 'P0002';
  end if;
  if v_th.status <> 'linked' then
    return 0;
  end if;
  if jsonb_typeof(coalesce(p_messages, '[]'::jsonb)) <> 'array' then
    raise exception 'messages must be an array' using errcode = '22023';
  end if;
  for v_m in select * from jsonb_array_elements(coalesce(p_messages, '[]'::jsonb)) loop
    v_mid := nullif(v_m ->> 'gmail_message_id', '');
    continue when v_mid is null;
    continue when exists (select 1 from public.outreach_touch where gmail_message_id = v_mid);
    v_dir := case when v_m ->> 'direction' = 'in' then 'in' else 'out' end;
    v_out := coalesce(nullif(v_m ->> 'outcome', ''), case when v_dir = 'in' then 'replied' else 'no_reply' end);
    if v_out not in ('no_reply', 'replied', 'meeting_booked', 'bounced', 'not_interested') then
      v_out := case when v_dir = 'in' then 'replied' else 'no_reply' end;
    end if;
    insert into public.outreach_touch (account_id, person_id, about_account_ids, touched_on, channel, direction, outcome,
      notes, actioned, via_account_id, done_by_name, gmail_thread_id, gmail_message_id, from_email, from_name,
      status, source, logged_by)
    values (v_th.account_id, v_th.person_id, v_th.about_account_ids, (v_m ->> 'touched_on')::date, 'email', v_dir, v_out,
      left(nullif(btrim(coalesce(v_m ->> 'snippet', '')), ''), 280), v_dir = 'out', v_th.via_account_id, v_th.done_by_name,
      v_th.gmail_thread_id, v_mid, nullif(lower(btrim(coalesce(v_m ->> 'from_email', ''))), ''),
      nullif(btrim(coalesce(v_m ->> 'from_name', '')), ''), 'logged', 'gmail', v_th.user_id)
    returning id into v_id;
    insert into public.audit_log (entity_table, entity_id, field, new_value, actor_user_id, actor_source, reason)
    values ('outreach_touch', v_id, 'logged', jsonb_build_object('account_id', v_th.account_id, 'direction', v_dir, 'outcome', v_out),
      v_th.user_id, 'job', 'gmail sync');
    v_n := v_n + 1;
  end loop;
  update public.gmail_thread set last_synced_at = now(),
    subject = coalesce(left(nullif(btrim(coalesce(p_subject, '')), ''), 300), subject)
   where id = p_thread_id;
  return v_n;
end;
$$;

-- Auto-pickup found a thread for an account: link it for the mailbox owner unless they unlinked it before.
create or replace function public.gmail_auto_link_thread(p_user_id uuid, p_gmail_thread_id text, p_account_id uuid, p_person_id uuid, p_subject text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if exists (select 1 from public.gmail_thread where user_id = p_user_id and gmail_thread_id = p_gmail_thread_id) then
    return null; -- already linked, or unlinked by the person: never taken again
  end if;
  if not exists (select 1 from public.outreach_account where account_id = p_account_id and removed_at is null) then
    return null;
  end if;
  insert into public.gmail_thread (user_id, gmail_thread_id, account_id, person_id, subject, auto, status)
  values (p_user_id, p_gmail_thread_id, p_account_id, p_person_id, left(nullif(btrim(coalesce(p_subject, '')), ''), 300), true, 'linked')
  returning id into v_id;
  insert into public.audit_log (entity_table, entity_id, field, new_value, actor_user_id, actor_source, reason)
  values ('gmail_thread', v_id, 'linked', jsonb_build_object('account_id', p_account_id), p_user_id, 'job', 'gmail auto-pickup');
  return v_id;
end;
$$;

create or replace function public.gmail_record_sync(p_user_id uuid, p_error text default null, p_last_pickup timestamptz default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.gmail_connection
     set last_sync_at = now(), last_error = left(nullif(p_error, ''), 500),
         last_pickup = coalesce(p_last_pickup, last_pickup)
   where user_id = p_user_id;
end;
$$;

-- Grants
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig, p.proname
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = any (array[
       'outreach_add_accounts', 'outreach_update_account', 'outreach_close_account', 'outreach_reopen_account',
       'outreach_remove_account', 'outreach_save_touch', 'outreach_void_touch', 'outreach_mark_handled',
       'outreach_save_next_step', 'outreach_finish_next_step', 'outreach_save_route', 'outreach_end_route',
       'outreach_save_contact_details', 'gmail_link_thread', 'gmail_unlink_thread', 'gmail_set_auto_pickup',
       'gmail_save_connection', 'gmail_disconnect', 'gmail_sync_thread', 'gmail_auto_link_thread', 'gmail_record_sync'])
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
    if r.proname like 'outreach\_%' or r.proname in ('gmail_link_thread', 'gmail_unlink_thread', 'gmail_set_auto_pickup') then
      execute format('grant execute on function %s to authenticated', r.sig);
    else
      execute format('grant execute on function %s to service_role', r.sig);
    end if;
  end loop;
end;
$$;

-- ===========================================================================
-- 10. Move the first attempt's rows in, then remove it
-- ===========================================================================

-- Accounts that were on the board or had logged activity.
insert into public.outreach_account (account_id, qualified_on, added_by, added_via, added_at)
select x.account_id, min(x.on_day),
       (array_agg(x.by order by x.at) filter (where exists (select 1 from public.app_user u where u.id = x.by)))[1], 'ui', min(x.at)
  from (
    select s.account_id, s.set_at::date as on_day, s.set_by as by, s.set_at as at from public.outreach_stage s
    union all
    select a.account_id, a.occurred_on, a.logged_by, a.logged_at from public.account_activity a where a.status = 'logged'
  ) x
  join public.account ac on ac.id = x.account_id and ac.merged_into_id is null
 group by x.account_id
on conflict (account_id) do nothing;

insert into public.outreach_touch (id, account_id, person_id, about_account_ids, touched_on, channel, direction, outcome,
  notes, actioned, status, void_reason, voided_at, source, logged_by, created_at)
select a.id, a.account_id, a.person_id,
       case when a.about_account_id is null or a.about_account_id = a.account_id then '{}'::uuid[] else array[a.about_account_id] end,
       a.occurred_on, a.channel, 'out', 'no_reply',
       nullif(concat_ws(E'\n', a.subject, a.note), ''),
       true, a.status, a.void_reason, a.voided_at, 'ui',
       case when exists (select 1 from public.app_user u where u.id = a.logged_by) then a.logged_by end,
       a.logged_at
  from public.account_activity a;

insert into public.audit_log (entity_table, entity_id, field, new_value, actor_source, reason)
select 'outreach_touch', t.id, 'moved', jsonb_build_object('from', 'account_activity'), 'job', 'S-local-121: first-attempt activity moved into the tracker'
  from public.outreach_touch t where t.source = 'ui' and exists (select 1 from public.account_activity a where a.id = t.id);

-- The first attempt's objects (views and functions first, then triggers, then tables).
drop view if exists public.v_outreach_board;
drop view if exists public.v_account_last_contact;
drop view if exists public.v_person_last_contact;
drop trigger if exists outreach_stage_follow_account_merge on public.account;
drop trigger if exists account_activity_follow_account_merge on public.account;
drop trigger if exists account_activity_follow_person_merge on public.person;
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = any (array[
       'add_account_tags', 'end_account_tag', 'add_reseller_link', 'end_reseller_link',
       'outreach_stage_rank', 'add_to_target_list', 'set_outreach_stage', 'outreach_stage_follow_merge',
       'log_account_activity', 'void_account_activity', 'account_activity_follow_merge'])
  loop
    execute format('drop function %s', r.sig);
  end loop;
end;
$$;
drop table if exists public.outreach_stage;
drop table if exists public.account_tag;
drop table if exists public.account_activity;

-- account_relationship back to its S-local-44 shape (no reseller_for rows exist).
alter table public.account_relationship drop constraint if exists account_relationship_reseller_source;
alter table public.account_relationship drop column if exists source_item_id;
alter table public.account_relationship drop constraint account_relationship_rel_type_check;
alter table public.account_relationship add constraint account_relationship_rel_type_check
  check (rel_type in ('integrator_for', 'dsp_for', 'uses_vendor', 'partner_case_study', 'resells_in', 'resells_for', 'program_member'));

-- Last contacted (contact card, Accounts): the newest logged outbound touch.
create view public.v_account_last_contact with (security_invoker = true) as
select x.account_id, max(x.touched_on) as last_touched_on, count(*) as touch_count
  from (
    select t.account_id, t.touched_on from public.outreach_touch t where t.status = 'logged' and t.direction = 'out'
    union all
    select u.id, t.touched_on from public.outreach_touch t cross join lateral unnest(t.about_account_ids) as u(id)
     where t.status = 'logged' and t.direction = 'out'
  ) x
 group by x.account_id;

create view public.v_person_last_contact with (security_invoker = true) as
select t.person_id,
       max(t.touched_on) as last_touched_on,
       max(t.touched_on) filter (where t.channel = 'email') as last_emailed_on
  from public.outreach_touch t
 where t.status = 'logged' and t.direction = 'out' and t.person_id is not null
 group by t.person_id;

revoke all on public.v_account_last_contact, public.v_person_last_contact from anon;
grant select on public.v_account_last_contact, public.v_person_last_contact to authenticated;

-- ===========================================================================
-- 11. Rule params and job switch
-- ===========================================================================
-- Mirrors DEFAULT_OUTREACH_PARAMS in src/modules/outreach/rules/status.ts.
insert into public.rule_version (rule, program, version, params, reason)
select 'outreach', 'dfr', 1,
       jsonb_build_object('slaDays', 3, 'cadenceDays', jsonb_build_array(3, 5, 7, 14), 'recycleDays', 90, 'timeZone', 'Asia/Kolkata'),
       'S-local-121: the outreach tracker''s timings (first touch within 3 days, follow-ups after 3/5/7/14 days, recycle after 90)'
 where not exists (select 1 from public.rule_version where rule = 'outreach' and program = 'dfr');

insert into public.job_switch (job, enabled, note) values
  ('gmail_sync', true, 'Gmail sync every 10 minutes: linked threads and auto-pickup for every connected mailbox (S-local-121)')
on conflict do nothing;

-- ===========================================================================
-- 12. Leads board "In outreach" (the S-local-120 definition; only campaign_on changes)
-- ===========================================================================
create or replace view public.v_lead_standing with (security_invoker = true) as
 WITH latest_lead AS (
         SELECT DISTINCT ON (l.account_id) l.account_id,
            l.id AS lead_id,
            l.status AS lead_status,
            l.disqualify_reason,
            l.qualified_at,
            l.disqualified_at,
            l.champion_id AS lead_champion_id,
            l.first_signal_claim_id
           FROM lead l
          WHERE l.program = 'dfr'::text AND NOT (l.status = 'disqualified'::text AND l.disqualify_undone_at IS NOT NULL)
          ORDER BY l.account_id, (l.status <> 'disqualified'::text) DESC, l.qualified_at DESC
        ), scored AS (
         SELECT p.account_id,
            COALESCE(p.fit_override, p.tier)::integer AS tier
           FROM account_dfr_profile p
        ), base AS (
         SELECT a_1.id AS account_id
           FROM account a_1
          WHERE a_1.merged_into_id IS NULL AND ((a_1.id IN ( SELECT scored.account_id
                   FROM scored
                  WHERE scored.tier = ANY (ARRAY[1, 2]))) OR (a_1.id IN ( SELECT latest_lead.account_id
                   FROM latest_lead)) OR (a_1.id IN ( SELECT c.subject_account_id
                   FROM claim c
                  WHERE c.claim_type = 'dock_deployment'::text AND c.status <> 'archived'::text AND COALESCE(c.confidence_override, c.confidence) = 'verified'::text AND lower(split_part(TRIM(BOTH FROM c.value ->> 'vendor'::text), ' '::text, 1)) = 'dji'::text)) OR (a_1.id IN ( SELECT ch.agency_account_id
                   FROM champion ch
                  WHERE ch.contact_status = ANY (ARRAY['champion'::text, 'decision_maker'::text]))))
        ), dock_checked AS (
         SELECT c.subject_account_id AS account_id,
            c.id AS dock_claim_id,
            lead_dock_problem(c.id) AS problem,
            COALESCE(( SELECT max(si.publish_date) AS max
                   FROM claim_evidence ce
                     JOIN source_item si ON si.id = ce.source_item_id
                  WHERE ce.claim_id = c.id AND ce.stance = 'supports'::text), c.event_date) AS proof_date
           FROM claim c
          WHERE c.claim_type = 'dock_deployment'::text AND c.status <> 'archived'::text AND COALESCE(c.confidence_override, c.confidence) = 'verified'::text AND lower(split_part(TRIM(BOTH FROM c.value ->> 'vendor'::text), ' '::text, 1)) = 'dji'::text AND (c.subject_account_id IN ( SELECT base.account_id
                   FROM base))
        ), dock AS (
         SELECT DISTINCT ON (x.account_id) x.account_id,
            x.dock_claim_id,
            x.problem
           FROM dock_checked x
          ORDER BY x.account_id, (
                CASE
                    WHEN x.problem IS NULL THEN 0
                    WHEN x.problem = 'dji_dock_too_old'::text THEN 1
                    ELSE 2
                END), x.proof_date DESC NULLS LAST, x.dock_claim_id
        ), supp_account AS (
         SELECT DISTINCT s.account_id
           FROM v_suppression_effective s
          WHERE s.account_id IS NOT NULL
        ), approachable AS (
         SELECT ch.agency_account_id AS account_id,
            count(*)::integer AS n
           FROM champion ch
             JOIN person pe ON pe.id = ch.person_id AND pe.merged_into_id IS NULL
             LEFT JOIN employment e1 ON e1.id = ch.employment_id
             LEFT JOIN LATERAL ( SELECT e.id,
                    e.last_verified_at,
                    e.end_date
                   FROM employment e
                  WHERE e.person_id = ch.person_id AND e.account_id = ch.agency_account_id
                  ORDER BY e.end_date NULLS FIRST, e.start_date DESC NULLS LAST
                 LIMIT 1) e2 ON e1.id IS NULL
          WHERE (ch.agency_account_id IN ( SELECT base.account_id
                   FROM base)) AND (ch.contact_status = ANY (ARRAY['champion'::text, 'decision_maker'::text])) AND NOT (ch.agency_account_id IN ( SELECT supp_account.account_id
                   FROM supp_account)) AND NOT (EXISTS ( SELECT 1
                   FROM person_email m
                     JOIN v_suppression_effective s ON s.email = lower(m.email)
                  WHERE m.person_id = ch.person_id)) AND COALESCE(e1.id, e2.id) IS NOT NULL AND (COALESCE(e1.end_date, e2.end_date) IS NULL OR COALESCE(e1.end_date, e2.end_date) > CURRENT_DATE) AND COALESCE(e1.last_verified_at, e2.last_verified_at) >= (now() - make_interval(months => rule_param_int('recheck'::text, 'employmentMonths'::text, 12)))
          GROUP BY ch.agency_account_id
        ), campaign_on AS (
         -- S-local-121: "In outreach" = the account has a logged outbound touch, direct or as an "also counts for"
         -- account (the column keeps its name in_campaign so the view's columns do not change).
         SELECT t.account_id
           FROM outreach_touch t
          WHERE t.status = 'logged'::text AND t.direction = 'out'::text
        UNION
         SELECT u.id AS account_id
           FROM outreach_touch t
             CROSS JOIN LATERAL unnest(t.about_account_ids) u(id)
          WHERE t.status = 'logged'::text AND t.direction = 'out'::text
        ), deal AS (
         SELECT DISTINCT ON (cl.account_id) cl.account_id,
            cl.crm_system,
            cl.crm_status,
            cl.crm_name
           FROM crm_link cl
          WHERE cl.kind <> 'contact'::text AND cl.gone_at IS NULL AND cl.crm_status = 'open_deal'::text AND (cl.account_id IN ( SELECT base.account_id
                   FROM base))
          ORDER BY cl.account_id, (cl.crm_system = 'flytforce'::text) DESC, cl.last_synced_at DESC
        ), parts AS (
         SELECT b.account_id,
            s.tier,
            d.dock_claim_id,
            COALESCE(ap.n, 0) AS approachable_contacts,
            array_remove(ARRAY[
                CASE
                    WHEN d.dock_claim_id IS NULL THEN 'confirmed_dji_dock'::text
                    ELSE d.problem
                END,
                CASE
                    WHEN COALESCE(ap.n, 0) = 0 THEN 'approachable_champion'::text
                    ELSE NULL::text
                END,
                CASE
                    WHEN s.tier IS NULL OR (s.tier <> ALL (ARRAY[1, 2])) THEN 'tier'::text
                    ELSE NULL::text
                END], NULL::text) AS missing,
            ll.lead_id,
            ll.lead_status,
            ll.disqualify_reason,
            ll.qualified_at,
            ll.disqualified_at,
            co.account_id IS NOT NULL AS in_campaign,
            dl.crm_system AS deal_crm_system,
            dl.crm_status AS deal_crm_status,
            dl.crm_name AS deal_crm_name
           FROM base b
             LEFT JOIN scored s ON s.account_id = b.account_id
             LEFT JOIN dock d ON d.account_id = b.account_id
             LEFT JOIN approachable ap ON ap.account_id = b.account_id
             LEFT JOIN latest_lead ll ON ll.account_id = b.account_id
             LEFT JOIN campaign_on co ON co.account_id = b.account_id
             LEFT JOIN deal dl ON dl.account_id = b.account_id
        ), stated AS (
         SELECT p.account_id,
            p.tier,
            p.dock_claim_id,
            p.approachable_contacts,
            p.missing,
            p.lead_id,
            p.lead_status,
            p.disqualify_reason,
            p.qualified_at,
            p.disqualified_at,
            p.in_campaign,
            p.deal_crm_system,
            p.deal_crm_status,
            p.deal_crm_name,
                CASE
                    WHEN p.lead_status IS NOT NULL AND p.lead_status <> 'disqualified'::text THEN 'mql'::text
                    WHEN p.lead_status = 'disqualified'::text THEN 'disqualified'::text
                    WHEN cardinality(p.missing) = 0 THEN 'candidate'::text
                    WHEN cardinality(p.missing) = 1 THEN 'one_step_away'::text
                    ELSE NULL::text
                END AS lead_state
           FROM parts p
        )
 SELECT a.id AS account_id,
    a.canonical_name AS account_name,
    a.country_code,
    a.owner_user_id,
    prof.agency_type,
    st.tier,
    prof.score,
    st.dock_claim_id,
    st.approachable_contacts,
    st.missing,
    st.lead_id,
    st.lead_status,
    st.disqualify_reason,
    st.qualified_at,
    st.disqualified_at,
    st.in_campaign,
    st.deal_crm_system,
    st.deal_crm_status,
    st.deal_crm_name,
    st.lead_state,
        CASE
            WHEN st.lead_state IS NULL THEN NULL::text
            WHEN st.deal_crm_system IS NOT NULL THEN 'handed_to_sales'::text
            WHEN st.lead_state = 'mql'::text AND st.in_campaign THEN 'in_outreach'::text
            WHEN st.lead_state = 'mql'::text THEN 'ready_to_contact'::text
            WHEN st.lead_state = 'disqualified'::text THEN 'not_now'::text
            ELSE 'researching'::text
        END AS board_column,
    a.segment
   FROM stated st
     JOIN account a ON a.id = st.account_id
     LEFT JOIN account_dfr_profile prof ON prof.account_id = st.account_id;


-- ===========================================================================
-- 13. Merges: the S-local-120 definitions plus the outreach tables
-- ===========================================================================
create or replace function public.merge_account(p_loser uuid, p_winner uuid, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_n integer;
  v_id uuid;
begin
  perform public.require_permission('record.merge');
  if p_loser = p_winner then
    raise exception 'cannot merge an account into itself' using errcode = 'P0001';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'a merge needs a reason' using errcode = 'P0001';
  end if;

  -- Lock both rows in id order (no deadlock, no cycle from a concurrent reverse merge).
  perform 1 from public.account where id in (p_loser, p_winner) order by id for update;
  select count(*) into v_n from public.account where id in (p_loser, p_winner);
  if v_n <> 2 then
    raise exception 'account not found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.account where id in (p_loser, p_winner) and merged_into_id is not null) then
    raise exception 'one of the accounts is already merged' using errcode = 'P0001';
  end if;

  -- Hierarchy: children of the loser move to the winner; a winner that hung under the loser takes the loser's parent.
  update public.account set parent_account_id = (select parent_account_id from public.account where id = p_loser)
   where id = p_winner and parent_account_id = p_loser;
  update public.account set parent_account_id = p_winner where parent_account_id = p_loser and id <> p_winner;

  -- Aliases move unless the winner already has the same name.
  update public.account_alias al set account_id = p_winner
   where al.account_id = p_loser
     and not exists (select 1 from public.account_alias w
                     where w.account_id = p_winner
                       and public.f_unaccent(lower(w.alias)) = public.f_unaccent(lower(al.alias)));

  update public.account_relationship set from_account_id = p_winner
   where from_account_id = p_loser and to_account_id <> p_winner;
  update public.account_relationship set to_account_id = p_winner
   where to_account_id = p_loser and from_account_id <> p_winner;
  update public.suppression set account_id = p_winner where account_id = p_loser;

  -- Jobs: a person's current job at the loser moves unless they already hold a current job at the winner.
  for v_id in
    select e.id from public.employment e
     where e.account_id = p_loser and e.end_date is null
       and exists (select 1 from public.employment w
                   where w.person_id = e.person_id and w.account_id = p_winner and w.end_date is null)
  loop
    perform public.merge_note('employment', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.employment e set account_id = p_winner
   where e.account_id = p_loser
     and not (e.end_date is null
              and exists (select 1 from public.employment w
                          where w.person_id = e.person_id and w.account_id = p_winner and w.end_date is null));

  update public.claim set subject_account_id = p_winner where subject_account_id = p_loser;
  update public.mention set resolved_account_id = p_winner where resolved_account_id = p_loser;
  update public.event_series set organiser_account_id = p_winner where organiser_account_id = p_loser;

  -- Champions (P6a): unique per person × agency × program.
  for v_id in
    select c.id from public.champion c
     where c.agency_account_id = p_loser
       and exists (select 1 from public.champion w
                   where w.person_id = c.person_id and w.agency_account_id = p_winner and w.program = c.program)
  loop
    perform public.merge_note('champion', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.champion c set agency_account_id = p_winner
   where c.agency_account_id = p_loser
     and not exists (select 1 from public.champion w
                     where w.person_id = c.person_id and w.agency_account_id = p_winner and w.program = c.program);

  -- Blocks (P6b): an active block on the loser moves unless the winner has the same active block.
  for v_id in
    select b.id from public.block_list b
     where b.account_id = p_loser and b.undone_at is null
       and exists (select 1 from public.block_list w
                   where w.account_id = p_winner and w.undone_at is null
                     and w.target_kind = b.target_kind and w.key_norm = b.key_norm)
  loop
    perform public.merge_note('block_list', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.block_list b set account_id = p_winner
   where b.account_id = p_loser
     and not (b.undone_at is null
              and exists (select 1 from public.block_list w
                          where w.account_id = p_winner and w.undone_at is null
                            and w.target_kind = b.target_kind and w.key_norm = b.key_norm));

  -- Research answers (P6d) and universe import rows (P6d).
  update public.research_answer set account_id = p_winner where account_id = p_loser;
  update public.import_row set match_account_id = p_winner where match_account_id = p_loser;
  update public.import_row set account_id = p_winner where account_id = p_loser;

  -- SCUBA / DFR profile: one per account. The winner's profile stands; the loser's is kept on the loser.
  if exists (select 1 from public.account_dfr_profile where account_id = p_loser) then
    if exists (select 1 from public.account_dfr_profile where account_id = p_winner) then
      perform public.merge_note('account_dfr_profile', p_loser, p_loser, p_winner, p_reason);
    else
      update public.account_dfr_profile set account_id = p_winner where account_id = p_loser;
    end if;
  end if;

  -- CRM links and warm paths (P6c). A warm path that would clash with one the
  -- winner already has stays on the loser; open suggestions there are marked
  -- gone (the next sync recomputes them); decided rows get an audit line.
  update public.crm_link set account_id = p_winner where account_id = p_loser;
  update public.crm_link set candidate_account_id = p_winner where candidate_account_id = p_loser;
  update public.crm_link set rejected_account_ids = array_replace(rejected_account_ids, p_loser, p_winner) where p_loser = any (rejected_account_ids);
  update public.warm_path w set target_account_id = p_winner
   where w.target_account_id = p_loser
     and not exists (
       select 1 from public.warm_path x
        where x.target_account_id = p_winner and x.link_type = w.link_type
          and coalesce(x.target_person_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.target_person_id, '00000000-0000-0000-0000-000000000000'::uuid)
          and coalesce(x.connector_account_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.connector_account_id, '00000000-0000-0000-0000-000000000000'::uuid)
          and coalesce(x.connector_person_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.connector_person_id, '00000000-0000-0000-0000-000000000000'::uuid));
  update public.warm_path w set connector_account_id = p_winner
   where w.connector_account_id = p_loser
     and not exists (
       select 1 from public.warm_path x
        where x.target_account_id = w.target_account_id and x.link_type = w.link_type
          and coalesce(x.target_person_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.target_person_id, '00000000-0000-0000-0000-000000000000'::uuid)
          and coalesce(x.connector_account_id, '00000000-0000-0000-0000-000000000000'::uuid) = p_winner
          and coalesce(x.connector_person_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.connector_person_id, '00000000-0000-0000-0000-000000000000'::uuid));
  for v_id in select id from public.warm_path
    where (target_account_id = p_loser or connector_account_id = p_loser) and status in ('used', 'not_useful') loop
    perform public.merge_note('warm_path', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.warm_path set status = 'gone'
   where (target_account_id = p_loser or connector_account_id = p_loser) and status = 'suggested';

  -- Account at an event (P9e, S-local-23c): unique per account × edition × role.
  for v_id in
    select p.id from public.event_presence p
     where p.account_id = p_loser
       and exists (select 1 from public.event_presence w where w.account_id = p_winner and w.edition_id = p.edition_id and w.role = p.role)
  loop
    perform public.merge_note('event_presence', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.event_presence p set account_id = p_winner
   where p.account_id = p_loser
     and not exists (select 1 from public.event_presence w where w.account_id = p_winner and w.edition_id = p.edition_id and w.role = p.role);

  -- ---- S-local-84 (remediation plan Phase 6): tables added after merge v2 ------------------------------------------
  -- History and run rows follow the record.
  update public.account_change set account_id = p_winner where account_id = p_loser;
  update public.ai_run set account_id = p_winner where account_id = p_loser;
  update public.feed_hit set account_hint_id = p_winner where account_hint_id = p_loser;
  update public.event_meeting set account_id = p_winner where account_id = p_loser;
  update public.framework set framework_holder_account_id = p_winner where framework_holder_account_id = p_loser;
  -- The search index is derived; its rows follow the record until the indexer rebuilds them.
  update public.search_chunk set account_id = p_winner where account_id = p_loser;
  -- FlytForce calls and notes saved for the account (S-local-82; caught by tests/db/merge-coverage.test.ts).
  update public.crm_record_item set account_id = p_winner where account_id = p_loser;

  -- Leads: one open lead per account and program. An open lead moves unless the winner has an open one.
  for v_id in
    select l.id from public.lead l
     where l.account_id = p_loser and l.status <> 'disqualified'
       and exists (select 1 from public.lead w where w.account_id = p_winner and w.program = l.program and w.status <> 'disqualified')
  loop
    perform public.merge_note('lead', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.lead l set account_id = p_winner
   where l.account_id = p_loser
     and not (l.status <> 'disqualified'
              and exists (select 1 from public.lead w where w.account_id = p_winner and w.program = l.program and w.status <> 'disqualified'));

  -- Automatic additions waiting for Keep / Undo show on the winner. Unique per account × run.
  for v_id in
    select b.id from public.auto_accept_batch b
     where b.account_id = p_loser and exists (select 1 from public.auto_accept_batch w where w.account_id = p_winner and w.run_ref = b.run_ref)
  loop
    perform public.merge_note('auto_accept_batch', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.auto_accept_batch b set account_id = p_winner
   where b.account_id = p_loser and not exists (select 1 from public.auto_accept_batch w where w.account_id = p_winner and w.run_ref = b.run_ref);

  -- Kundli documents: unique per account × version; a clashing version stays on the merged record.
  for v_id in
    select k.id from public.kundli_doc k
     where k.account_id = p_loser and exists (select 1 from public.kundli_doc w where w.account_id = p_winner and w.version = k.version)
  loop
    perform public.merge_note('kundli_doc', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.kundli_doc k set account_id = p_winner
   where k.account_id = p_loser and not exists (select 1 from public.kundli_doc w where w.account_id = p_winner and w.version = k.version);

  -- One partner row, one people-follow per user, one news watch and one web watch per account.
  if exists (select 1 from public.partner where account_id = p_loser) then
    if exists (select 1 from public.partner where account_id = p_winner) then
      perform public.merge_note('partner', (select id from public.partner where account_id = p_loser), p_loser, p_winner, p_reason);
    else
      update public.partner set account_id = p_winner where account_id = p_loser;
    end if;
  end if;
  update public.account_watch a set account_id = p_winner
   where a.account_id = p_loser and not exists (select 1 from public.account_watch w where w.account_id = p_winner and w.user_id = a.user_id);
  for v_id in
    select f.id from public.feed f
     where f.account_id = p_loser and f.kind in ('account_watch', 'site')
       and exists (select 1 from public.feed w where w.account_id = p_winner and w.kind = f.kind)
  loop
    -- The radar skips merged accounts, so this watch stops; the winner's own watch searches on.
    perform public.merge_note('feed', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.feed f set account_id = p_winner
   where f.account_id = p_loser
     and not (f.kind in ('account_watch', 'site') and exists (select 1 from public.feed w where w.account_id = p_winner and w.kind = f.kind));

  -- The AI Account Brief is a cache: the loser's moves only when the winner has none (the job rewrites it).
  if not exists (select 1 from public.account_brief where account_id = p_winner) then
    update public.account_brief set account_id = p_winner where account_id = p_loser;
  end if;
  -- account_derived_snapshot stays on the loser on purpose: it is the last state change detection saw for that record.
  -- S-local-112 (23 Nov 2026): SSP research record and account status, one row per account each.
  -- The winner's row stands; the loser's stays on the loser (like account_dfr_profile).
  if exists (select 1 from public.account_research where account_id = p_loser) then
    if exists (select 1 from public.account_research where account_id = p_winner) then
      perform public.merge_note('account_research', p_loser, p_loser, p_winner, p_reason);
    else
      update public.account_research set account_id = p_winner where account_id = p_loser;
    end if;
  end if;
  if exists (select 1 from public.account_review_status where account_id = p_loser) then
    if exists (select 1 from public.account_review_status where account_id = p_winner) then
      perform public.merge_note('account_review_status', p_loser, p_loser, p_winner, p_reason);
    else
      update public.account_review_status set account_id = p_winner where account_id = p_loser;
    end if;
  end if;
  -- ---- end S-local-84

  -- ---- S-local-121: the outreach tracker ------------------------------------------------------------------------
  -- One outreach row per account: the winner's stands; the loser's stays on the loser.
  if exists (select 1 from public.outreach_account where account_id = p_loser) then
    if exists (select 1 from public.outreach_account where account_id = p_winner) then
      perform public.merge_note('outreach_account', p_loser, p_loser, p_winner, p_reason);
    else
      update public.outreach_account set account_id = p_winner where account_id = p_loser;
    end if;
  end if;
  -- Touches and threads follow the record; "also counts for" lists are re-pointed without duplicates or self-links.
  update public.outreach_touch set account_id = p_winner where account_id = p_loser;
  update public.outreach_touch set via_account_id = case when account_id = p_winner then null else p_winner end where via_account_id = p_loser;
  update public.outreach_touch
     set about_account_ids = array(select distinct x from unnest(array_replace(about_account_ids, p_loser, p_winner)) x where x <> account_id)
   where p_loser = any (about_account_ids) or p_winner = any (about_account_ids);
  update public.gmail_thread set account_id = p_winner where account_id = p_loser;
  update public.gmail_thread set via_account_id = case when account_id = p_winner then null else p_winner end where via_account_id = p_loser;
  update public.gmail_thread
     set about_account_ids = array(select distinct x from unnest(array_replace(about_account_ids, p_loser, p_winner)) x where x <> account_id)
   where p_loser = any (about_account_ids) or p_winner = any (about_account_ids);
  -- One open next step per account: when both have one, the loser's is cleared (noted) and the winner's stands.
  for v_id in
    select s.id from public.outreach_next_step s
     where s.account_id = p_loser and s.done_at is null and s.cleared_at is null
       and exists (select 1 from public.outreach_next_step w where w.account_id = p_winner and w.done_at is null and w.cleared_at is null)
  loop
    perform public.merge_note('outreach_next_step', v_id, p_loser, p_winner, p_reason);
    update public.outreach_next_step set cleared_at = now() where id = v_id;
  end loop;
  update public.outreach_next_step set account_id = p_winner where account_id = p_loser;
  -- Routes: an open route that would clash with one the winner has, or point at itself, is ended (noted).
  for v_id in
    select r.id from public.outreach_route r
     where r.ended_at is null and (r.from_account_id = p_loser or r.to_account_id = p_loser)
       and ((case when r.from_account_id = p_loser then p_winner else r.from_account_id end)
              = (case when r.to_account_id = p_loser then p_winner else r.to_account_id end)
            or exists (select 1 from public.outreach_route w
                        where w.ended_at is null and w.id <> r.id
                          and w.from_account_id = (case when r.from_account_id = p_loser then p_winner else r.from_account_id end)
                          and w.to_account_id = (case when r.to_account_id = p_loser then p_winner else r.to_account_id end)))
  loop
    perform public.merge_note('outreach_route', v_id, p_loser, p_winner, p_reason);
    update public.outreach_route set ended_at = now(), end_reason = 'account merged' where id = v_id;
  end loop;
  update public.outreach_route set from_account_id = p_winner where from_account_id = p_loser and to_account_id <> p_winner;
  update public.outreach_route set to_account_id = p_winner where to_account_id = p_loser and from_account_id <> p_winner;
  -- ---- end S-local-121

  update public.account set merged_into_id = p_winner where merged_into_id = p_loser;
  update public.account set merged_into_id = p_winner where id = p_loser;

  perform public.write_audit('account', p_loser, 'merged_into_id', null, to_jsonb(p_winner), 'ui', p_reason, null);
end;
$$;

create or replace function public.merge_person(p_loser uuid, p_winner uuid, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_n integer;
  v_id uuid;
begin
  perform public.require_permission('record.merge');
  if p_loser = p_winner then
    raise exception 'cannot merge a person into themselves' using errcode = 'P0001';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'a merge needs a reason' using errcode = 'P0001';
  end if;

  perform 1 from public.person where id in (p_loser, p_winner) order by id for update;
  select count(*) into v_n from public.person where id in (p_loser, p_winner);
  if v_n <> 2 then
    raise exception 'person not found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.person where id in (p_loser, p_winner) and merged_into_id is not null) then
    raise exception 'one of the people is already merged' using errcode = 'P0001';
  end if;

  -- Emails are unique across people, so they always move.
  update public.person_email set person_id = p_winner where person_id = p_loser;

  -- Jobs: a current job moves unless the winner already has a current job at that agency.
  for v_id in
    select e.id from public.employment e
     where e.person_id = p_loser and e.end_date is null
       and exists (select 1 from public.employment w
                   where w.person_id = p_winner and w.account_id = e.account_id and w.end_date is null)
  loop
    perform public.merge_note('employment', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.employment e set person_id = p_winner
   where e.person_id = p_loser
     and not (e.end_date is null
              and exists (select 1 from public.employment w
                          where w.person_id = p_winner and w.account_id = e.account_id and w.end_date is null));

  update public.claim set subject_person_id = p_winner where subject_person_id = p_loser;
  update public.mention set resolved_person_id = p_winner where resolved_person_id = p_loser;

  -- Champions (P6a): unique per person × agency × program.
  for v_id in
    select c.id from public.champion c
     where c.person_id = p_loser
       and exists (select 1 from public.champion w
                   where w.person_id = p_winner and w.agency_account_id = c.agency_account_id and w.program = c.program)
  loop
    perform public.merge_note('champion', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.champion c set person_id = p_winner
   where c.person_id = p_loser
     and not exists (select 1 from public.champion w
                     where w.person_id = p_winner and w.agency_account_id = c.agency_account_id and w.program = c.program);

  -- Event appearances (P6a): unique per edition × person × role.
  for v_id in
    select a.id from public.event_appearance a
     where a.person_id = p_loser
       and exists (select 1 from public.event_appearance w
                   where w.person_id = p_winner and w.edition_id = a.edition_id and w.role = a.role)
  loop
    perform public.merge_note('event_appearance', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.event_appearance a set person_id = p_winner
   where a.person_id = p_loser
     and not exists (select 1 from public.event_appearance w
                     where w.person_id = p_winner and w.edition_id = a.edition_id and w.role = a.role);

  -- Community memberships (P6a): one open membership per community × person.
  for v_id in
    select m.id from public.community_membership m
     where m.person_id = p_loser and m.until is null
       and exists (select 1 from public.community_membership w
                   where w.person_id = p_winner and w.community_id = m.community_id and w.until is null)
  loop
    perform public.merge_note('community_membership', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.community_membership m set person_id = p_winner
   where m.person_id = p_loser
     and not (m.until is null
              and exists (select 1 from public.community_membership w
                          where w.person_id = p_winner and w.community_id = m.community_id and w.until is null));

  -- Blocks (P6b): an active block on the loser moves unless the winner has the same active block.
  for v_id in
    select b.id from public.block_list b
     where b.person_id = p_loser and b.undone_at is null
       and exists (select 1 from public.block_list w
                   where w.person_id = p_winner and w.undone_at is null
                     and w.target_kind = b.target_kind and w.key_norm = b.key_norm)
  loop
    perform public.merge_note('block_list', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.block_list b set person_id = p_winner
   where b.person_id = p_loser
     and not (b.undone_at is null
              and exists (select 1 from public.block_list w
                          where w.person_id = p_winner and w.undone_at is null
                            and w.target_kind = b.target_kind and w.key_norm = b.key_norm));

  -- Research answers (P6d).
  update public.research_answer set person_id = p_winner where person_id = p_loser;

  -- CRM links and warm paths (P6c): same rules as for accounts.
  update public.crm_link set person_id = p_winner where person_id = p_loser;
  update public.warm_path w set target_person_id = p_winner
   where w.target_person_id = p_loser
     and not exists (
       select 1 from public.warm_path x
        where x.target_account_id = w.target_account_id and x.link_type = w.link_type
          and coalesce(x.target_person_id, '00000000-0000-0000-0000-000000000000'::uuid) = p_winner
          and coalesce(x.connector_account_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.connector_account_id, '00000000-0000-0000-0000-000000000000'::uuid)
          and coalesce(x.connector_person_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.connector_person_id, '00000000-0000-0000-0000-000000000000'::uuid));
  update public.warm_path w set connector_person_id = p_winner
   where w.connector_person_id = p_loser
     and not exists (
       select 1 from public.warm_path x
        where x.target_account_id = w.target_account_id and x.link_type = w.link_type
          and coalesce(x.target_person_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.target_person_id, '00000000-0000-0000-0000-000000000000'::uuid)
          and coalesce(x.connector_account_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(w.connector_account_id, '00000000-0000-0000-0000-000000000000'::uuid)
          and coalesce(x.connector_person_id, '00000000-0000-0000-0000-000000000000'::uuid) = p_winner);
  for v_id in select id from public.warm_path
    where (target_person_id = p_loser or connector_person_id = p_loser) and status in ('used', 'not_useful') loop
    perform public.merge_note('warm_path', v_id, p_loser, p_winner, p_reason);
  end loop;
  update public.warm_path set status = 'gone'
   where (target_person_id = p_loser or connector_person_id = p_loser) and status = 'suggested';

  -- ---- S-local-84 (remediation plan Phase 6): tables added after merge v2 ------------------------------------------
  update public.event_meeting set person_id = p_winner where person_id = p_loser;
  -- The AI contact summary is a cache: the loser's moves only when the winner has none.
  if not exists (select 1 from public.contact_summary where person_id = p_winner) then
    update public.contact_summary set person_id = p_winner where person_id = p_loser;
  end if;
  -- ---- end S-local-84

  -- ---- S-local-121: the outreach tracker ------------------------------------------------------------------------
  update public.outreach_touch set person_id = p_winner where person_id = p_loser;
  update public.gmail_thread set person_id = p_winner where person_id = p_loser;
  -- Contact details: one row per person; the winner's stands, the loser's stays on the loser.
  if exists (select 1 from public.outreach_contact where person_id = p_loser) then
    if exists (select 1 from public.outreach_contact where person_id = p_winner) then
      perform public.merge_note('outreach_contact', p_loser, p_loser, p_winner, p_reason);
    else
      update public.outreach_contact set person_id = p_winner where person_id = p_loser;
    end if;
  end if;
  -- ---- end S-local-121

  update public.person set merged_into_id = p_winner where merged_into_id = p_loser;
  update public.person set merged_into_id = p_winner where id = p_loser;

  perform public.write_audit('person', p_loser, 'merged_into_id', null, to_jsonb(p_winner), 'ui', p_reason, null);
end;
$$;
