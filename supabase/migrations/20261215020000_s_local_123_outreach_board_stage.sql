-- S-local-123 (owner, 15 Dec 2026: "i wanted a kanban board type for outreach tracker, just how it's planned";
-- approved in chat with "yes"): the Outreach board's column on each tracked account, as in the 25 Nov 2026 plan
-- (glittery-frolicking-bear, S-local-120 outreach_stage, dropped by S-local-121).
--
-- Columns: Target list → Outreach sent → Replied → Meeting set → Converted, and Dead (= closed) off to the side.
-- A person sets every move (outreach_set_stage), except: the first outbound activity moves Target list → Outreach
-- sent; Close moves to Dead; Reopen moves back to the column it was in before Close (Meeting set → Replied, as the date
-- may be gone; no record → Outreach sent, or Target list when nothing was sent). Moving
-- backwards or out of Dead needs a reason; Meeting set needs the meeting date. Replies and AI never move a card.
-- Rule twin: src/modules/outreach/rules/board-stage.ts.

alter table public.outreach_account
  add column stage text not null default 'target' check (stage in ('target', 'sent', 'replied', 'meeting', 'converted', 'dead')),
  add column stage_reason text check (stage_reason is null or char_length(stage_reason) <= 500),
  add column meeting_on date,
  add column stage_set_by uuid references public.app_user (id),
  add column stage_set_at timestamptz not null default now();

-- Existing rows: closed → Dead; anything sent → Outreach sent; the rest stay on Target list.
update public.outreach_account o
   set stage = case
                 when o.closed_reason is not null then 'dead'
                 when exists (select 1 from public.outreach_touch t
                               where t.status = 'logged' and t.direction = 'out'
                                 and (t.account_id = o.account_id or o.account_id = any (t.about_account_ids))) then 'sent'
                 else 'target'
               end,
       stage_set_at = coalesce(o.closed_at, o.added_at);

alter table public.outreach_account
  add constraint outreach_account_dead_is_closed check ((stage = 'dead') = (closed_reason is not null)),
  add constraint outreach_account_meeting_date check (stage <> 'meeting' or meeting_on is not null);
create index outreach_account_stage_idx on public.outreach_account (stage) where removed_at is null;

-- Does the account have a logged outbound activity (direct or "also counts for")?
create or replace function public.outreach_has_outbound(p_account_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.outreach_touch t
                  where t.status = 'logged' and t.direction = 'out'
                    and (t.account_id = p_account_id or p_account_id = any (t.about_account_ids)));
$$;
revoke execute on function public.outreach_has_outbound(uuid) from public, anon, authenticated;

-- Target list → Outreach sent for these accounts (only those still on Target list). Audited.
create or replace function public.outreach_mark_sent(p_account_ids uuid[], p_source text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  for v_id in
    update public.outreach_account set stage = 'sent', stage_reason = null, stage_set_by = (select auth.uid()), stage_set_at = now()
     where account_id = any (p_account_ids) and stage = 'target' and removed_at is null
    returning account_id
  loop
    perform public.write_audit('outreach_account', v_id, 'stage', to_jsonb('target'::text), to_jsonb('sent'::text), p_source, 'first outbound activity', null);
  end loop;
end;
$$;
revoke execute on function public.outreach_mark_sent(uuid[], text) from public, anon, authenticated;

-- Move a card. Dead is reached through outreach_close_account (reason list); leaving Dead reopens the account.
create or replace function public.outreach_set_stage(p_account_id uuid, p_stage text, p_reason text default null, p_meeting_on date default null, p_source text default 'ui')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.outreach_account;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_rank_old integer;
  v_rank_new integer;
begin
  perform public.outreach_guard(p_source);
  if p_stage is null or p_stage not in ('target', 'sent', 'replied', 'meeting', 'converted') then
    raise exception 'stage must be target, sent, replied, meeting or converted (close the account to move it to dead)' using errcode = '22023';
  end if;
  select * into v_old from public.outreach_account where account_id = p_account_id for update;
  if not found or v_old.removed_at is not null then
    raise exception 'account is not in outreach' using errcode = 'P0002';
  end if;
  if v_old.stage = p_stage and (p_stage <> 'meeting' or p_meeting_on is not distinct from v_old.meeting_on) then
    return;
  end if;
  v_rank_old := array_position(array['target', 'sent', 'replied', 'meeting', 'converted'], v_old.stage);
  v_rank_new := array_position(array['target', 'sent', 'replied', 'meeting', 'converted'], p_stage);
  if (v_old.stage = 'dead' or (v_rank_old is not null and v_rank_new < v_rank_old)) and v_reason is null then
    raise exception 'moving back or out of dead needs a reason' using errcode = '22023';
  end if;
  if p_stage = 'meeting' and p_meeting_on is null then
    raise exception 'meeting set needs the meeting date' using errcode = '22023';
  end if;
  update public.outreach_account
     set stage = p_stage, stage_reason = v_reason, meeting_on = case when p_stage = 'meeting' then p_meeting_on else meeting_on end,
         stage_set_by = (select auth.uid()), stage_set_at = now(),
         closed_reason = null, close_note = null, closed_at = null
   where account_id = p_account_id;
  -- A closed account's open step was cleared on close; nothing else changes here.
  perform public.write_audit('outreach_account', p_account_id, 'stage', to_jsonb(v_old.stage), to_jsonb(p_stage), p_source, v_reason, null);
end;
$$;
revoke execute on function public.outreach_set_stage(uuid, text, text, date, text) from public, anon;
grant execute on function public.outreach_set_stage(uuid, text, text, date, text) to authenticated;

-- The functions that keep the column in step (S-local-121 definitions plus the stage lines).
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
           qualified_on = coalesce(p_qualified_on, current_date), added_by = (select auth.uid()), added_via = p_source, added_at = now(),
           stage = 'target', stage_reason = null, meeting_on = null, stage_set_by = (select auth.uid()), stage_set_at = now()
     where account_id = p_account_id;
    perform public.write_audit('outreach_account', p_account_id, 'removed_at', to_jsonb(v_row.removed_at), 'null'::jsonb, p_source, 'added to outreach again', null);
  else
    insert into public.outreach_account (account_id, qualified_on, added_by, added_via, stage, stage_set_by)
    values (p_account_id, coalesce(p_qualified_on, current_date), (select auth.uid()), p_source, 'target', (select auth.uid()));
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
  -- Closed = the board's Dead column (S-local-123); the stage before it is kept in the audit row.
  update public.outreach_account
     set closed_reason = p_reason, close_note = v_note, closed_at = now(),
         stage = 'dead', stage_reason = coalesce(v_note, p_reason), stage_set_by = (select auth.uid()), stage_set_at = now()
   where account_id = p_account_id;
  perform public.write_audit('outreach_account', p_account_id, 'stage', to_jsonb(v_old.stage), to_jsonb('dead'::text), p_source, coalesce(v_note, p_reason), null);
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
  -- Out of Dead (S-local-123): back to the column it was in before Close (from the audit row Close wrote); without
  -- one, Outreach sent when anything was sent, else Target list.
  update public.outreach_account
     set closed_reason = null, close_note = null, closed_at = null,
         stage = coalesce(
           (select case when l.old_value #>> '{}' = 'meeting' then 'replied' else l.old_value #>> '{}' end from public.audit_log l
             where l.entity_table = 'outreach_account' and l.entity_id = p_account_id and l.field = 'stage'
               and l.new_value = to_jsonb('dead'::text) and l.old_value #>> '{}' in ('target', 'sent', 'replied', 'meeting', 'converted')
             order by l.at desc limit 1),
           case when public.outreach_has_outbound(p_account_id) then 'sent' else 'target' end),
         stage_reason = 'reopened', meeting_on = null, stage_set_by = (select auth.uid()), stage_set_at = now()
   where account_id = p_account_id;
  perform public.write_audit('outreach_account', p_account_id, 'closed_reason', to_jsonb(v_old.closed_reason), 'null'::jsonb, p_source, 'reopened', null);
end;
$$;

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
    -- The first outbound activity moves Target list → Outreach sent (S-local-123), for the account and "also counts for".
    if v_new.direction = 'out' then
      perform public.outreach_mark_sent(array_prepend(v_new.account_id, v_new.about_account_ids), p_source);
    end if;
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
    if v_new.direction = 'out' then
      perform public.outreach_mark_sent(array_prepend(v_new.account_id, v_new.about_account_ids), p_source);
    end if;
  end if;
  return v_id;
end;
$$;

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
    if v_dir = 'out' then
      perform public.outreach_mark_sent(array_prepend(v_th.account_id, v_th.about_account_ids), 'job');
    end if;
  end loop;
  update public.gmail_thread set last_synced_at = now(),
    subject = coalesce(left(nullif(btrim(coalesce(p_subject, '')), ''), 300), subject)
   where id = p_thread_id;
  return v_n;
end;
$$;
