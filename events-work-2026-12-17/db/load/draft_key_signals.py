"""Draft key signals for every event, written from the data only (counts and names, no opinions), 17 Dec 2026.
The event page design says "Draft · agent will write these". One batch, source AGENT, so it can be undone with
undo_batch. Events that already have a key signal are skipped. Prints SQL for db/psql.sh -1 -f -.
"""
import json, os, subprocess, sys, uuid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def q(sqltext):
    r = subprocess.run([os.path.join(ROOT, 'db', 'psql.sh'), '-Atc', sqltext], capture_output=True, text=True, check=True)
    return json.loads(r.stdout or 'null')
ACCOUNT = {'Police & public safety', 'Government', 'Enterprise security', 'Security company', 'Lead'}
rows = q("select event_attendance_summary()")
events = q("select jsonb_agg(jsonb_build_object('id', id, 'todo', still_to_research)) from data.event where deleted_at is null")
have = set(q("select coalesce(jsonb_agg(distinct event), '[]') from data.key_signal where deleted_at is null"))
by = {}
for r in rows: by.setdefault(r['event'], []).append(r)
def names(L, n=5):
    L = sorted(L); return ', '.join(L[:n]) + (f' and {len(L) - n} more' if len(L) > n else '')
NS = uuid.UUID('5ec0a000-0000-4000-8000-000000000003'); out = []
for e in events:
    if e['id'] in have: continue
    R = by.get(e['id'], []); acc = [r for r in R if r['type'] in ACCOUNT]
    dock = [r['name'] for r in acc if r['dji'] and (r['in27'] or r['past'])]
    a27 = [r for r in acc if r['in27']]; dock27 = [r for r in a27 if r['dji']]
    sig = []
    if dock: sig.append(('For', f"{len(dock)} verified DJI dock user{'s' if len(dock) != 1 else ''} seen here: {names(dock)}."))
    if a27: sig.append(('For', f"{len(a27)} buyer account{'s' if len(a27) != 1 else ''} already confirmed for 2027, {len(dock27)} of them verified DJI dock user{'s' if len(dock27) != 1 else ''}."))
    if any(r['in27'] and r['name'].lower().startswith('dji') for r in R): sig.append(('For', 'DJI is confirmed for 2027.'))
    kp = [r['name'] for r in R if r['kp'] and r['in27']]
    if kp: sig.append(('For', f"Known partners confirmed for 2027: {names(kp)}."))
    # No "Still to check" line: whether the 2027 lists are out lives in exhibitors_2027 / speakers_2027 (009).
    for i, (kind, line) in enumerate(sig):
        out.append({'id': str(uuid.uuid5(NS, f"{e['id']}|{i}")), 'name': line, 'event': e['id'], 'kind': kind, 'position': i})
print('\\set ON_ERROR_STOP on')
WHO = 'Draft key signals from the data (Claude, 17 Dec 2026)'
if out:
    print(f"select start_batch('Draft key signals, written from the data', 'AGENT', '{WHO}') as b \\gset k_")
    for i in range(0, len(out), 250):
        print("select upsert_records('key_signal', $J$" + json.dumps(out[i:i+250], ensure_ascii=False) + f"$J$::jsonb, 'AGENT', '{WHO}', :'k_b') \\g /dev/null")
print(f'-- {len(out)} signals for {len({o["event"] for o in out})} events', file=sys.stderr)
