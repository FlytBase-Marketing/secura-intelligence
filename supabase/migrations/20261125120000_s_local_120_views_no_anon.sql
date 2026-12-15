-- S-local-116 / S-local-120 follow-up: the RLS sweep (rls_report) found the three views created for the
-- outreach work with the default anon privileges. Revoke them; the views stay readable by authenticated
-- (security_invoker: their base tables decide who sees what).
revoke all on public.v_account_last_contact from anon;
revoke all on public.v_person_last_contact from anon;
revoke all on public.v_outreach_board from anon;
