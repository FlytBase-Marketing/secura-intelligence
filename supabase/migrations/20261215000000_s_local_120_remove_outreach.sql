-- S-local-120 (owner decision 32, 27 Nov 2026; approved with the O1 plan): remove the old outreach feature.
-- Campaigns, Playbooks, Resources (S-local-39), the Markets messaging matrix (S-local-39 messaging_cell) and the
-- AI personal fields of campaign contacts (S-local-43) are replaced by the outreach tracker (S-local-121).
-- Every table dropped here was empty in dev on 27 Nov 2026.
--
-- Kept: compliance_signoff, is_eu_eea(), record_compliance_signoff, the permissions outreach.write and
-- compliance.signoff. The value 'personal_fields' stays in the AI step CHECK lists (history rows); nothing writes it.

-- 1. Things that read the campaign tables are redefined first, so the drops below need no cascade.

-- Saved views: back to the S-local-37 policy (the S-local-39 branch read campaign audiences).
drop policy saved_view_read on public.saved_view;
create policy saved_view_read on public.saved_view for select to authenticated
  using ((owner_id = (select auth.uid()) or shared) and (select public.authorize('view.save')));

-- Leads board "In outreach": no account is in outreach until S-local-121. Otherwise the S-local-107 definition.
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
         -- S-local-120: campaigns are removed; S-local-121 points this at the outreach tracker.
         SELECT NULL::uuid AS account_id
          WHERE false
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

-- merge_account / merge_person: the S-local-112 and S-local-84 definitions without the campaign lines.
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

  update public.person set merged_into_id = p_winner where merged_into_id = p_loser;
  update public.person set merged_into_id = p_winner where id = p_loser;

  perform public.write_audit('person', p_loser, 'merged_into_id', null, to_jsonb(p_winner), 'ui', p_reason, null);
end;
$$;

-- 2. The views that read the functions, then the functions (every overload of each name).
drop view if exists public.v_campaign_contact;
drop view if exists public.v_outreach_contact;

do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = any (array['outreach_sending_state', 'outreach_steps_ok', 'outreach_campaign_editable', 'save_playbook_version', 'create_resource', 'add_resource_version', 'create_campaign', 'set_campaign_audience', 'add_campaign_contacts', 'remove_campaign_contact', 'set_campaign_contacts', 'set_campaign_playbook', 'set_campaign_schedule', 'set_campaign_status', 'set_messaging_cell', 'confirm_messaging_cell', 'save_personal_fields', 'approve_personal_fields', 'reject_personal_fields'])
  loop
    execute format('drop function %s', r.sig);
  end loop;
end;
$$;

-- 3. Tables (children first).
drop table public.messaging_cell;
drop table public.campaign_contact;
drop table public.campaign;
drop table public.outreach_playbook_version;
drop table public.outreach_playbook;
drop table public.resource_version;
drop table public.resource;

-- 4. The resources bucket (empty) and its policies.
drop policy if exists resources_read on storage.objects;
drop policy if exists resources_insert on storage.objects;
-- Newer Supabase refuses direct deletes from storage tables; then the empty bucket stays, with no policy left.
do $$
begin
  delete from storage.buckets where id = 'resources' and not exists (select 1 from storage.objects o where o.bucket_id = 'resources');
exception when others then
  raise notice 'resources bucket kept (empty, no policies): %', sqlerrm;
end;
$$;
