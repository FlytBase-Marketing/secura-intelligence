-- S-local-116 (owner approved 24 Nov 2026): log outreach a person sent by hand, outside the outreach feature.
-- Owner decision 1 keeps the Lemlist `activity` table on hold, so this is `account_activity`, a separate table.
-- No sending, no Lemlist, no inbox reading. Logging is by hand, after the person sends.
--
-- Writes only through RPCs (outreach.write: member, approver, admin). Rows are never hard-deleted:
-- a mistake is voided with a reason. Every write is audited (write_audit).
-- The Auto-accept job never calls these RPCs (no AI or auto-accept path writes activity).

create table public.account_activity (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.account (id),
  person_id uuid references public.person (id),
  channel text not null check (channel in ('email', 'linkedin', 'call', 'meeting', 'other')),
  occurred_on date not null,
  subject text check (subject is null or char_length(subject) <= 200),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'logged' check (status in ('logged', 'voided')),
  void_reason text,
  logged_by uuid not null references auth.users (id),
  logged_at timestamptz not null default now(),
  voided_at timestamptz,
  source_item_id uuid references public.source_item (id),
  -- The future-date rule is checked in log_account_activity (now() is not allowed in a CHECK).
  constraint account_activity_void_reason check (status = 'logged' or (void_reason is not null and char_length(btrim(void_reason)) > 0))
);

create index account_activity_account_idx on public.account_activity (account_id, occurred_on desc) where status = 'logged';
create index account_activity_person_idx on public.account_activity (person_id, occurred_on desc) where status = 'logged';

alter table public.account_activity enable row level security;

create policy account_activity_read on public.account_activity
  for select to authenticated
  using ((select public.authorize('outreach.write')));

revoke all on public.account_activity from anon, authenticated;
grant select on public.account_activity to authenticated;

-- Newest logged touch per account (any channel) and per contact.
create or replace view public.v_account_last_contact with (security_invoker = true) as
select a.account_id,
       max(a.occurred_on) as last_occurred_on,
       count(*) as logged_count
  from public.account_activity a
 where a.status = 'logged'
 group by a.account_id;

create or replace view public.v_person_last_contact with (security_invoker = true) as
select a.person_id,
       max(a.occurred_on) as last_occurred_on,
       max(a.occurred_on) filter (where a.channel = 'email') as last_emailed_on
  from public.account_activity a
 where a.status = 'logged' and a.person_id is not null
 group by a.person_id;

grant select on public.v_account_last_contact, public.v_person_last_contact to authenticated;

-- Log one touch. The contact, if any, must be a person who is not merged away.
create or replace function public.log_account_activity(
  p_account_id uuid,
  p_person_id uuid,
  p_channel text,
  p_occurred_on date,
  p_subject text,
  p_note text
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
  if p_person_id is not null and not exists (select 1 from public.person where id = p_person_id and merged_into_id is null) then
    raise exception 'contact not found' using errcode = 'P0002';
  end if;
  if v_subject is not null and char_length(v_subject) > 200 then
    raise exception 'subject is longer than 200 characters' using errcode = '22001';
  end if;
  if v_note is not null and char_length(v_note) > 500 then
    raise exception 'note is longer than 500 characters' using errcode = '22001';
  end if;

  insert into public.account_activity (account_id, person_id, channel, occurred_on, subject, note, logged_by)
  values (p_account_id, p_person_id, p_channel, p_occurred_on, v_subject, v_note, (select auth.uid()))
  returning id into v_id;

  perform public.write_audit('account_activity', v_id, 'logged', null,
    jsonb_build_object('account_id', p_account_id, 'person_id', p_person_id, 'channel', p_channel,
                       'occurred_on', p_occurred_on, 'subject', v_subject),
    'ui', null, null);
  return v_id;
end;
$$;

-- Void a mistaken entry. The row stays; it simply stops counting as a contact.
create or replace function public.void_account_activity(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_old public.account_activity;
begin
  perform public.require_permission('outreach.write');
  if v_reason is null then
    raise exception 'a reason is required' using errcode = '22023';
  end if;
  select * into v_old from public.account_activity where id = p_id for update;
  if not found then
    raise exception 'activity not found' using errcode = 'P0002';
  end if;
  if v_old.status = 'voided' then
    return;
  end if;
  update public.account_activity
     set status = 'voided', void_reason = v_reason, voided_at = now()
   where id = p_id;
  perform public.write_audit('account_activity', p_id, 'status', to_jsonb(v_old.status), to_jsonb('voided'::text),
    'ui', v_reason, null);
end;
$$;

revoke execute on function public.log_account_activity(uuid, uuid, text, date, text, text) from public, anon;
revoke execute on function public.void_account_activity(uuid, text) from public, anon;
grant execute on function public.log_account_activity(uuid, uuid, text, date, text, text) to authenticated;
grant execute on function public.void_account_activity(uuid, text) to authenticated;

-- Merges (S-local-84 rule): when an account or person is merged into a winner, its activity moves to the winner.
-- Done by trigger so the merge functions stay unchanged; merge_coverage lists this table as exempt with this reason.
create or replace function public.account_activity_follow_merge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.merged_into_id is not null and old.merged_into_id is null then
    if tg_table_name = 'account' then
      update public.account_activity set account_id = new.merged_into_id where account_id = new.id;
    else
      update public.account_activity set person_id = new.merged_into_id where person_id = new.id;
    end if;
  end if;
  return new;
end;
$$;

create trigger account_activity_follow_account_merge
  after update of merged_into_id on public.account
  for each row execute function public.account_activity_follow_merge();

create trigger account_activity_follow_person_merge
  after update of merged_into_id on public.person
  for each row execute function public.account_activity_follow_merge();
