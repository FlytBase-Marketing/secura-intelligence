-- S-local-120 (drafted 25 Nov 2026 from the approved workflow; approval pending the owner's
-- confirmation, see docs/schema-changes.md). The Outreach board: one card per account, six stages.
--   target -> sent -> replied -> meeting -> converted,  and dead from any stage (reason required).
-- A person sets every move. Nothing moves from replies, AI or a timer. Sending stays off (owner decision 18).
--
-- Writes only through RPCs (outreach.write: member, approver, admin). Audited (write_audit).

-- ===========================================================================
-- 1. outreach_stage: the board card for an account.
-- ===========================================================================
create table public.outreach_stage (
  account_id uuid primary key references public.account (id),
  stage text not null check (stage in ('target', 'sent', 'replied', 'meeting', 'converted', 'dead')),
  stage_reason text check (stage_reason is null or char_length(stage_reason) <= 500),
  meeting_on date,
  set_by uuid not null default auth.uid() references public.app_user (id),
  set_at timestamptz not null default now(),
  constraint outreach_stage_meeting_date check (stage <> 'meeting' or meeting_on is not null),
  constraint outreach_stage_dead_reason check (stage <> 'dead' or (stage_reason is not null and char_length(btrim(stage_reason)) > 0))
);

alter table public.outreach_stage enable row level security;
revoke all on public.outreach_stage from anon;
revoke insert, update, delete, truncate on public.outreach_stage from authenticated;
grant select on public.outreach_stage to authenticated;
create policy outreach_stage_read on public.outreach_stage for select to authenticated
  using ((select public.authorize('outreach.write')));

comment on table public.outreach_stage is 'S-local-120: the Outreach board stage of one account (target, sent, replied, meeting, converted, dead). Written only by add_to_target_list / set_outreach_stage / log_account_activity.';

-- Stage order for "backwards needs a reason" (dead is handled separately).
create or replace function public.outreach_stage_rank(p_stage text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_stage when 'target' then 0 when 'sent' then 1 when 'replied' then 2 when 'meeting' then 3 when 'converted' then 4 else null end
$$;

-- Put an account on the Target list (the board's first column), and tag it Prospect.
create or replace function public.add_to_target_list(p_account_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_permission('outreach.write');
  if not exists (select 1 from public.account where id = p_account_id and merged_into_id is null) then
    raise exception 'account not found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.outreach_stage where account_id = p_account_id) then
    return;
  end if;
  insert into public.outreach_stage (account_id, stage) values (p_account_id, 'target');
  if not exists (select 1 from public.account_tag where account_id = p_account_id and tag = 'prospect' and ended_at is null) then
    insert into public.account_tag (account_id, tag, reason) values (p_account_id, 'prospect', nullif(btrim(coalesce(p_reason, '')), ''));
  end if;
  perform public.write_audit('outreach_stage', p_account_id, 'stage', null, to_jsonb('target'::text), 'ui', p_reason, null);
end;
$$;

-- A person moves a card. Dead needs a reason; any backwards move needs a reason; meeting needs a date.
create or replace function public.set_outreach_stage(
  p_account_id uuid,
  p_stage text,
  p_reason text default null,
  p_meeting_on date default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_old text;
  v_old_rank integer;
  v_new_rank integer;
begin
  perform public.require_permission('outreach.write');
  if p_stage not in ('target', 'sent', 'replied', 'meeting', 'converted', 'dead') then
    raise exception 'unknown stage %', p_stage using errcode = '22023';
  end if;
  select stage into v_old from public.outreach_stage where account_id = p_account_id;
  if not found then
    raise exception 'this account is not on the target list' using errcode = 'P0002';
  end if;
  if p_stage = v_old then
    return;
  end if;
  if p_stage = 'dead' and v_reason is null then
    raise exception 'a reason is required to mark dead' using errcode = '22023';
  end if;
  if p_stage = 'meeting' and p_meeting_on is null then
    raise exception 'a meeting date is required' using errcode = '22023';
  end if;
  v_old_rank := public.outreach_stage_rank(v_old);
  v_new_rank := public.outreach_stage_rank(p_stage);
  if v_old <> 'dead' and v_new_rank is not null and v_old_rank is not null and v_new_rank < v_old_rank and v_reason is null then
    raise exception 'a reason is required to move a card back' using errcode = '22023';
  end if;
  if v_old = 'dead' and v_reason is null then
    raise exception 'a reason is required to bring a card back from dead' using errcode = '22023';
  end if;

  update public.outreach_stage
     set stage = p_stage, stage_reason = v_reason,
         meeting_on = case when p_stage = 'meeting' then p_meeting_on else meeting_on end,
         set_by = (select auth.uid()), set_at = now()
   where account_id = p_account_id;
  perform public.write_audit('outreach_stage', p_account_id, 'stage', to_jsonb(v_old), to_jsonb(p_stage), 'ui', v_reason, null);
end;
$$;

-- ===========================================================================
-- 2. log_account_activity: the S-local-116 RPC with the S-local-117 About and S-local-119 purpose.
--    Logging an outreach to an account moves its card to Outreach sent when it is on the target list
--    (or, if it was never added, adds it to the target list first, then sent: the person did email it).
-- ===========================================================================
drop function if exists public.log_account_activity(uuid, uuid, text, date, text, text);

create or replace function public.log_account_activity(
  p_account_id uuid,
  p_person_id uuid,
  p_channel text,
  p_occurred_on date,
  p_subject text,
  p_note text,
  p_purpose text default null,
  p_about_account_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_subject text := nullif(btrim(coalesce(p_subject, '')), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_stage text;
begin
  perform public.require_permission('outreach.write');
  if p_channel is null or p_channel not in ('email', 'linkedin', 'call', 'meeting', 'other') then
    raise exception 'channel must be email, linkedin, call, meeting or other' using errcode = '22023';
  end if;
  if p_occurred_on is null or p_occurred_on > (now() at time zone 'utc')::date + 1 then
    raise exception 'the date must be today or earlier' using errcode = '22023';
  end if;
  if not exists (select 1 from public.account where id = p_account_id and merged_into_id is null) then
    raise exception 'account not found' using errcode = 'P0002';
  end if;
  if p_about_account_id is not null and not exists (select 1 from public.account where id = p_about_account_id and merged_into_id is null) then
    raise exception 'the account this is about was not found' using errcode = 'P0002';
  end if;
  if p_person_id is not null and not exists (select 1 from public.person where id = p_person_id and merged_into_id is null) then
    raise exception 'contact not found' using errcode = 'P0002';
  end if;
  if p_purpose is not null and p_purpose not in ('partnership', 'intro_to_new_account', 'other') then
    raise exception 'purpose must be partnership, intro_to_new_account or other' using errcode = '22023';
  end if;
  if v_subject is not null and char_length(v_subject) > 200 then
    raise exception 'subject is longer than 200 characters' using errcode = '22001';
  end if;
  if v_note is not null and char_length(v_note) > 500 then
    raise exception 'note is longer than 500 characters' using errcode = '22001';
  end if;

  insert into public.account_activity (account_id, person_id, channel, occurred_on, subject, note, logged_by, about_account_id, purpose)
  values (p_account_id, p_person_id, p_channel, p_occurred_on, v_subject, v_note, (select auth.uid()), p_about_account_id, p_purpose)
  returning id into v_id;

  select stage into v_stage from public.outreach_stage where account_id = p_account_id;
  if not found then
    insert into public.outreach_stage (account_id, stage) values (p_account_id, 'sent');
    insert into public.account_tag (account_id, tag) values (p_account_id, 'prospect')
      on conflict do nothing;
  elsif v_stage = 'target' then
    update public.outreach_stage set stage = 'sent', set_by = (select auth.uid()), set_at = now() where account_id = p_account_id;
  end if;

  perform public.write_audit('account_activity', v_id, 'logged', null,
    jsonb_build_object('account_id', p_account_id, 'about_account_id', p_about_account_id, 'purpose', p_purpose,
                       'person_id', p_person_id, 'channel', p_channel, 'occurred_on', p_occurred_on, 'subject', v_subject),
    'ui', null, null);
  return v_id;
end;
$$;

revoke execute on function public.log_account_activity(uuid, uuid, text, date, text, text, text, uuid) from public, anon;
grant execute on function public.log_account_activity(uuid, uuid, text, date, text, text, text, uuid) to authenticated;
revoke execute on function public.add_to_target_list(uuid, text) from public, anon;
grant execute on function public.add_to_target_list(uuid, text) to authenticated;
revoke execute on function public.set_outreach_stage(uuid, text, text, date) from public, anon;
grant execute on function public.set_outreach_stage(uuid, text, text, date) to authenticated;

-- ===========================================================================
-- 3. The board: one row per card, with the account name and its outreach counts.
-- ===========================================================================
create or replace view public.v_outreach_board with (security_invoker = true) as
select s.account_id,
       a.canonical_name,
       a.kind,
       s.stage,
       s.stage_reason,
       s.meeting_on,
       s.set_at,
       act.last_occurred_on,
       coalesce(act.logged_count, 0) as logged_count,
       act.last_about_account_id
  from public.outreach_stage s
  join public.account a on a.id = s.account_id and a.merged_into_id is null
  left join lateral (
    select max(x.occurred_on) as last_occurred_on,
           count(*) as logged_count,
           (array_agg(x.about_account_id order by x.occurred_on desc, x.logged_at desc))[1] as last_about_account_id
      from public.account_activity x
     where x.account_id = s.account_id and x.status = 'logged'
  ) act on true;

grant select on public.v_outreach_board to authenticated;

-- ===========================================================================
-- 4. Merges (S-local-84): the card follows the winner when the winner has none; otherwise it stays on
--    the merged account as history (exempt in merge_coverage with this reason).
-- ===========================================================================
create or replace function public.outreach_stage_follow_merge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.merged_into_id is not null and old.merged_into_id is null then
    update public.outreach_stage set account_id = new.merged_into_id
     where account_id = new.id
       and not exists (select 1 from public.outreach_stage w where w.account_id = new.merged_into_id);
  end if;
  return new;
end;
$$;

drop trigger if exists outreach_stage_follow_account_merge on public.account;
create trigger outreach_stage_follow_account_merge
  after update of merged_into_id on public.account
  for each row execute function public.outreach_stage_follow_merge();
