-- S-local-117, 118, 119 (approved by the user in chat, 25 Nov 2026: "approved yaar go ahead";
-- recorded in docs/schema-changes.md). Manual accounts, tags, reseller links, outreach About and purpose.
--
-- Writes only through RPCs (accounts.write: member, approver, admin). Every write is audited (write_audit).
-- Rows are never hard-deleted: a link is ended with a reason, a tag is removed with a reason.
--
-- Partners are NOT a tag here: a partner is an account with a `partner` row (S-local-58, owner: "partners
-- are a filter on accounts"). The Partner filter reads that table.

-- ===========================================================================
-- 1. account_tag (S-local-118): Reseller / Prospect / Customer, filters on the Accounts list.
--    Reseller also matches kind = 'reseller' (S-local-32) so both paths show in the same filter.
-- ===========================================================================
create table public.account_tag (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.account (id),
  tag text not null check (tag in ('reseller', 'prospect', 'customer')),
  added_by uuid not null default auth.uid() references public.app_user (id),
  source_item_id uuid references public.source_item (id),
  reason text check (reason is null or char_length(reason) <= 500),
  ended_at timestamptz,
  ended_by uuid references public.app_user (id),
  ended_reason text check (ended_reason is null or char_length(btrim(ended_reason)) > 0),
  created_at timestamptz not null default now(),
  constraint account_tag_end_reason check (ended_at is null or (ended_reason is not null and ended_by is not null))
);
create unique index account_tag_open_unique on public.account_tag (account_id, tag) where ended_at is null;
create index account_tag_tag_idx on public.account_tag (tag) where ended_at is null;

alter table public.account_tag enable row level security;
revoke all on public.account_tag from anon;
revoke insert, update, delete, truncate on public.account_tag from authenticated;
grant select on public.account_tag to authenticated;
create policy account_tag_read on public.account_tag for select to authenticated
  using ((select public.authorize('accounts.write')));

comment on table public.account_tag is 'S-local-118: a tag on an account (reseller, prospect, customer). Written only by add_account_tags / end_account_tag. Partner is the partner table, not a tag.';

-- Add tags. At least one tag is required (the manual add form asks for it). A source is required for a
-- manual add (the form sends one). Existing open tags are left alone.
create or replace function public.add_account_tags(
  p_account_id uuid,
  p_tags text[],
  p_source_item_id uuid default null,
  p_reason text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tag text;
  v_added integer := 0;
begin
  perform public.require_permission('accounts.write');
  if p_tags is null or cardinality(p_tags) = 0 then
    raise exception 'at least one tag is required' using errcode = '22023';
  end if;
  if not exists (select 1 from public.account where id = p_account_id and merged_into_id is null) then
    raise exception 'account not found' using errcode = 'P0002';
  end if;
  foreach v_tag in array p_tags loop
    if v_tag not in ('reseller', 'prospect', 'customer') then
      raise exception 'unknown tag %', v_tag using errcode = '22023';
    end if;
    if exists (select 1 from public.account_tag where account_id = p_account_id and tag = v_tag and ended_at is null) then
      continue;
    end if;
    insert into public.account_tag (account_id, tag, source_item_id, reason)
    values (p_account_id, v_tag, p_source_item_id, nullif(btrim(coalesce(p_reason, '')), ''));
    v_added := v_added + 1;
    perform public.write_audit('account_tag', p_account_id, 'tag', null, to_jsonb(v_tag), 'ui', p_reason, p_source_item_id);
  end loop;
  return v_added;
end;
$$;

-- End a tag, with a reason. The row stays (history).
create or replace function public.end_account_tag(p_account_id uuid, p_tag text, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  perform public.require_permission('accounts.write');
  if v_reason is null then
    raise exception 'a reason is required' using errcode = '22023';
  end if;
  update public.account_tag
     set ended_at = now(), ended_by = (select auth.uid()), ended_reason = v_reason
   where account_id = p_account_id and tag = p_tag and ended_at is null;
  if not found then
    raise exception 'no open tag % on this account', p_tag using errcode = 'P0002';
  end if;
  perform public.write_audit('account_tag', p_account_id, 'tag', to_jsonb(p_tag), null, 'ui', v_reason, null);
end;
$$;

-- ===========================================================================
-- 2. reseller link (S-local-118): reseller_for = from the reseller to the account it serves.
--    Not resells_for (that is maker/territory, S-local-32). A source is always required.
-- ===========================================================================
alter table public.account_relationship drop constraint account_relationship_rel_type_check;
alter table public.account_relationship add constraint account_relationship_rel_type_check
  check (rel_type in ('integrator_for', 'dsp_for', 'uses_vendor', 'partner_case_study', 'resells_in', 'resells_for', 'program_member', 'reseller_for'));

alter table public.account_relationship add column source_item_id uuid references public.source_item (id);
alter table public.account_relationship add constraint account_relationship_reseller_source
  check (rel_type <> 'reseller_for' or source_item_id is not null or evidence_claim_id is not null);
comment on column public.account_relationship.source_item_id is 'S-local-118: the page or pasted text that shows the link (required for reseller_for).';

create or replace function public.add_reseller_link(
  p_reseller_id uuid,
  p_account_id uuid,
  p_since date,
  p_until date,
  p_source_item_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_is_reseller boolean;
begin
  perform public.require_permission('accounts.write');
  if p_source_item_id is null then
    raise exception 'a source is required for a reseller link' using errcode = '22023';
  end if;
  if p_reseller_id = p_account_id then
    raise exception 'an account cannot be its own reseller' using errcode = '22023';
  end if;
  if not exists (select 1 from public.account where id = p_account_id and merged_into_id is null)
     or not exists (select 1 from public.account where id = p_reseller_id and merged_into_id is null) then
    raise exception 'account not found' using errcode = 'P0002';
  end if;
  select (k.kind = 'reseller') or exists (select 1 from public.account_tag t
            where t.account_id = p_reseller_id and t.tag = 'reseller' and t.ended_at is null)
    into v_is_reseller
    from public.account k where k.id = p_reseller_id;
  if not v_is_reseller then
    raise exception 'the reseller must be tagged Reseller first' using errcode = '22023';
  end if;
  if p_until is not null and p_since is not null and p_until < p_since then
    raise exception 'until is before since' using errcode = '22023';
  end if;

  insert into public.account_relationship (from_account_id, to_account_id, rel_type, since, until, source_item_id, created_by)
  values (p_reseller_id, p_account_id, 'reseller_for', p_since, p_until, p_source_item_id, (select auth.uid()))
  on conflict (from_account_id, to_account_id, rel_type) where until is null do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.account_relationship
     where from_account_id = p_reseller_id and to_account_id = p_account_id and rel_type = 'reseller_for' and until is null;
    return v_id;
  end if;
  perform public.write_audit('account_relationship', v_id, 'reseller_for', null,
    jsonb_build_object('reseller', p_reseller_id, 'account', p_account_id), 'ui', null, p_source_item_id);
  return v_id;
end;
$$;

-- End a link with a reason. The row stays, with until set.
create or replace function public.end_reseller_link(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  perform public.require_permission('accounts.write');
  if v_reason is null then
    raise exception 'a reason is required' using errcode = '22023';
  end if;
  update public.account_relationship set until = current_date, updated_at = now()
   where id = p_id and rel_type = 'reseller_for' and until is null;
  if not found then
    raise exception 'no open reseller link' using errcode = 'P0002';
  end if;
  perform public.write_audit('account_relationship', p_id, 'until', null, to_jsonb(current_date), 'ui', v_reason, null);
end;
$$;

-- ===========================================================================
-- 3. account_activity (S-local-117 About, S-local-119 purpose). The log RPC itself is replaced in
--    20261125110000 (it also moves the outreach stage). Here only the columns and the merge follow.
-- ===========================================================================
alter table public.account_activity add column about_account_id uuid references public.account (id);
alter table public.account_activity add column purpose text
  check (purpose is null or purpose in ('partnership', 'intro_to_new_account', 'other'));
alter table public.account_activity add constraint account_activity_about_not_self
  check (about_account_id is null or about_account_id <> account_id);
alter table public.account_activity add constraint account_activity_intro_needs_about
  check (purpose is distinct from 'intro_to_new_account' or about_account_id is not null);
comment on column public.account_activity.about_account_id is 'S-local-117: the account the outreach is about, when it is not the account contacted (e.g. a reseller emailed about one of its accounts). Never changes Last contacted of the about account.';
comment on column public.account_activity.purpose is 'S-local-119: partnership | intro_to_new_account | other.';

-- Merges: re-point the new columns when an account is merged, the same way as the S-local-116 trigger.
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
      update public.account_activity set about_account_id = new.merged_into_id where about_account_id = new.id;
      update public.account_tag set account_id = new.merged_into_id
       where account_id = new.id
         and not exists (select 1 from public.account_tag t2 where t2.account_id = new.merged_into_id and t2.tag = account_tag.tag and t2.ended_at is null);
    else
      update public.account_activity set person_id = new.merged_into_id where person_id = new.id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists account_activity_follow_account_merge on public.account;
create trigger account_activity_follow_account_merge
  after update of merged_into_id on public.account
  for each row execute function public.account_activity_follow_merge();
drop trigger if exists account_activity_follow_person_merge on public.person;
create trigger account_activity_follow_person_merge
  after update of merged_into_id on public.person
  for each row execute function public.account_activity_follow_merge();
