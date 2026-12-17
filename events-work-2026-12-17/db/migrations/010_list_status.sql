-- 2027 exhibitor and speaker lists (owner, 17 Dec 2026): "If the 2027 exhibitor list or speaker list is not published,
-- it should say that, not the fact that we have not checked it."
-- Two Select fields on Event say whether each 2027 list is out. Empty = nobody has checked the event's site yet.
-- The event page shows these two instead of "Still to research" (the research sheet's note on what our research had
-- not covered); the field itself stays for the Master sheet.
select create_field('event', 'exhibitors_2027', '2027 exhibitor list', 'SELECT',
  '[{"value":"Not published yet","color":"gray"},{"value":"Published, not read yet","color":"orange"},{"value":"Published and read","color":"green"},{"value":"No exhibition","color":"gray"}]',
  null, 'Whether the 2027 exhibitor list is out, checked on the event''s own site. Empty = not checked yet.');
select create_field('event', 'speakers_2027', '2027 speaker list', 'SELECT',
  '[{"value":"Not published yet","color":"gray"},{"value":"Published, not read yet","color":"orange"},{"value":"Published and read","color":"green"},{"value":"No speaker programme","color":"gray"}]',
  null, 'Whether the 2027 speaker list or programme is out, checked on the event''s own site. Empty = not checked yet.');

-- The drafted key signals "Still to check: …" (db/load/draft_key_signals.py) repeated that research note as an open
-- question. Remove the ones that script wrote and nobody has edited since; deleted, not erased, so restore_record undoes it.
do $$
declare r record;
begin
  for r in
    select id from data.key_signal
     where deleted_at is null
       and name like 'Still to check: %'
       and created_by_name = 'Draft key signals from the data (Claude, 17 Dec 2026)'
       and updated_by_name = created_by_name
  loop
    perform public.delete_record('key_signal', r.id, 'AI_ON_COMMAND', 'Kanchi', 'Replaced by 2027 exhibitor list / 2027 speaker list (010)');
  end loop;
end $$;
