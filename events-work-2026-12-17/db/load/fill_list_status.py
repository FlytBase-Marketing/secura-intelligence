"""Fills Event › 2027 exhibitor list / 2027 speaker list (migration 009) from the web check of 17 Dec 2026,
event-views/lists-2027/results.json (one entry per event: what the event's own site showed, with the page and a line of
evidence). Only fills fields nobody has set yet, so a person's value always wins; "unclear" is left empty (the page
says "Not checked yet"). Matched on event_id. Prints SQL for db/psql.sh -1 -f -, one batch (source AGENT), so
undo_batch takes it back.
"""
import json, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
R = json.load(open(os.path.join(ROOT, 'event-views', 'lists-2027', 'results.json')))['results']
EX = {'published': 'Published, not read yet', 'not_published': 'Not published yet', 'no_exhibition': 'No exhibition'}
SP = {'published': 'Published, not read yet', 'not_published': 'Not published yet', 'no_programme': 'No speaker programme'}
WHO = 'Web check of the 2027 lists (Claude, 17 Dec 2026)'
print('\\set ON_ERROR_STOP on')
print(f"select start_batch('2027 exhibitor and speaker lists, checked on each event''s site', 'AGENT', '{WHO}') as b \\gset l_")
for field, key, words in (('exhibitors_2027', 'exhibitors', EX), ('speakers_2027', 'speakers', SP)):
    rows = [{'event_id': r['event_id'], 'v': words[r[key]]} for r in R if r.get(key) in words]
    print(f"""select upsert_records('event', coalesce((
  select jsonb_agg(jsonb_build_object('id', e.id, '{field}', v.v))
    from jsonb_to_recordset($J${json.dumps(rows, ensure_ascii=False)}$J$::jsonb) as v(event_id int, v text)
    join data.event e on e.event_id::int = v.event_id and e.deleted_at is null
   where e.{field} is null), '[]'::jsonb), 'AGENT', '{WHO}', :'l_b', 'Checked on the event''s own site; evidence in event-views/lists-2027/results.json') \\g /dev/null""")
n = lambda k, w: sum(1 for r in R if r.get(k) in w)
print(f"-- {len(R)} events checked; exhibitors set {n('exhibitors', EX)}, speakers set {n('speakers', SP)}", file=sys.stderr)
