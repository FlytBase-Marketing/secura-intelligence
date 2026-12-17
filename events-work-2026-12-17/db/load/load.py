"""One-time load of the handed-over master data into the events database (17 Dec 2026).
Reads event-views/master/master.xlsx (Events, Orgs, Attendance, Dock users), priority/v2/verdicts.json and
priority/kanchi-event-calls.json. Prints SQL that calls the database's own write functions; pipe it to db/psql.sh -1 -f -.
  - master rows load with source IMPORT, one batch per tab
  - Kanchi's own event calls set Decision with source MANUAL, actor Kanchi
  - every other v2 verdict becomes an open suggestion on Decision, from the verdict agents
"""
import json, os, re, sys, uuid
import openpyxl

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
EV = os.path.join(ROOT, 'event-views')
ACTOR = 'Load of master data, 17 Dec 2026 (Sheet rev 249)'
NS = uuid.UUID('5ec0a000-0000-4000-8000-000000000001')
uid = lambda kind, key: str(uuid.uuid5(NS, f'{kind}:{key}'))   # stable ids: a re-run updates, never duplicates

wb = openpyxl.load_workbook(os.path.join(EV, 'master', 'master.xlsx'), read_only=True)
def tab(name):
    rows = list(wb[name].iter_rows(values_only=True))
    return [dict(zip(rows[0], r)) for r in rows[1:]]
clean = lambda v: None if v is None or str(v).strip() == '' else (v if isinstance(v, (int, float)) else str(v).strip())
def link(v):
    v = clean(v)
    if not v: return None
    m = re.match(r'^\[(.*?)\]\((.*?)\)$', v)
    return m.group(2) if m else v
def num(v):
    v = clean(v)
    return None if v is None else float(str(v).replace(',', ''))

out = []
def sql(s): out.append(s)
def dq(obj):
    s = json.dumps(obj, ensure_ascii=False)
    assert '$J$' not in s
    return f'$J${s}$J$::jsonb'
def tq(text):
    assert '$T$' not in text
    return f'$T${text}$T$'
def batch(var, name):
    sql(f"select start_batch({tq(name)}, 'IMPORT', {tq(ACTOR)}) as b \\gset {var}_")
def upsert(obj, rows, var):
    for i in range(0, len(rows), 250):
        sql(f"select upsert_records('{obj}', {dq(rows[i:i+250])}, 'IMPORT', {tq(ACTOR)}, :'{var}_b') \\g /dev/null")

verdicts = {int(v['id']): v for v in json.load(open(os.path.join(EV, 'priority', 'v2', 'verdicts.json')))}
calls = {int(c['id']): c for c in json.load(open(os.path.join(EV, 'priority', 'kanchi-event-calls.json')))['calls']}

# ── events ──
events = []
for r in tab('Events'):
    eid = int(r['Event ID']); v = verdicts.get(eid, {})
    events.append({'id': uid('event', eid), 'name': r['Event'], 'event_id': eid,
        'dates_2027': clean(r['Dates 2027']), 'place': clean(r['Place']), 'region': clean(r['Region']),
        'attendees': num(r['Attendees']), 'exhibitors': num(r['Exhibitors']),
        'what_it_is': clean(r['What it is']), 'size_and_audience': clean(r['Size and audience']), 'drone_sessions': clean(r['Drone sessions']),
        'coverage': clean(r['Coverage']), 'still_to_research': clean(r['Still to research']), 'official_link': link(r['Official link']),
        'research_status': clean(r['Research status']),
        'dock_users': clean('; '.join(v.get('dock_users') or [])), 'icp_accounts': clean('; '.join(v.get('icp') or [])),
        'signals': clean(v.get('signals')), 'tech_partner': clean(', '.join(v.get('tech_partners') or [])),
        'local_partner': clean(v.get('local_partner')) or clean(r['Local partner']),
        'evidence_used': clean(v.get('evidence_basis')), 'data_gaps': clean(v.get('data_gaps')), 'confidence': clean(v.get('confidence'))})
event_by_name = {e['name']: e['id'] for e in events}

# ── organisations ──
orgs = [{'id': uid('org', r['Organisation'].lower()), 'name': r['Organisation'], 'type': clean(r['Type']),
         'dji_dock': clean(r['DJI dock']), 'dock_brand': clean(r['Dock brand']), 'dock_source': clean(r['Dock source']),
         'annual_revenue': clean(r['Annual revenue']) and str(clean(r['Annual revenue'])), 'revenue_period': clean(r['Revenue period']) and str(clean(r['Revenue period'])),
         'revenue_basis': clean(r['Revenue basis']), 'revenue_source': clean(r['Revenue source']), 'revenue_note': clean(r['Revenue note'])}
        for r in tab('Orgs')]
org_by_name = {o['name']: o['id'] for o in orgs}

# ── attendance ── (the org's country is on the attendance rows in the Sheet: take the first stated one)
att = []; country = {}
for i, r in enumerate(tab('Attendance')):
    o = r['Organisation']; yr = clean(r['Edition year']); yr = yr and str(yr)
    if clean(r['Country']) and o not in country: country[o] = clean(r['Country'])
    att.append({'id': uid('attendance', i), 'name': f"{o} at {r['Event']}" + (f" ({yr})" if yr else ''),
        'org': org_by_name[o], 'event': event_by_name[r['Event']], 'edition_year': yr, 'status': clean(r['Status']),
        'role': clean(r['Role']), 'person_or_stand': clean(r['Person or stand']) and str(clean(r['Person or stand'])),
        'name_at_the_event': clean(r['Name at the event']), 'dock_or_drone_note': clean(r['Dock or drone note']),
        'found_in': clean(r['Found in']), 'source_link': link(r['Source link']), 'note': clean(r['Note'])})
for o in orgs: o['country'] = country.get(o['name'])

# ── dock users ── (one row per dock account; the Sheet repeats it per event)
docks = {}
for r in tab('Dock users'):
    o = r['Organisation']
    if o in docks: continue
    docks[o] = {'id': uid('dock_user', o.lower()), 'name': o, 'org': org_by_name.get(o), 'dji_dock': clean(r['DJI dock']),
                'dock_brand': clean(r['Dock brand']), 'dock_source': clean(r['Dock source']), 'dock_note': clean(r['Dock note']),
                'evidence': clean(r['Evidence']), 'account_name': clean(r['Account name'])}

sql('\\set ON_ERROR_STOP on')
batch('ev', 'Master Sheet: Events tab + priority v2 summaries'); upsert('event', events, 'ev')
batch('org', 'Master Sheet: Orgs tab'); upsert('org', orgs, 'org')
batch('att', 'Master Sheet: Attendance tab'); upsert('attendance', att, 'att')
batch('dock', 'Master Sheet: Dock users tab'); upsert('dock_user', list(docks.values()), 'dock')

# ── decisions: Kanchi's calls are hers; every other verdict is an open suggestion ──
sql("select start_batch('Priority v2 verdicts (16 Dec 2026)', 'AGENT', 'Verdict agents (priority v2)') as b \\gset vd_")
n_call = n_sug = 0
for e in events:
    eid = e['event_id']; v = verdicts.get(eid)
    if eid in calls:
        c = calls[eid]; n_call += 1
        # the priority Sheet's verdict word for her call (her "Not for Secura (agenda)" is No-go there); her own words go in the note
        sql(f"select update_record('event', '{e['id']}', {dq({'decision': v['verdict']})}, 'MANUAL', 'Kanchi', null, null, {tq('Her call on 16 Dec 2026: ' + c['call'] + '. ' + c['said'])}) \\g /dev/null")
    elif v:
        n_sug += 1
        sql(f"select suggest('event', '{e['id']}', 'decision', {dq(v['verdict'])}, {tq(v['reason'])}, 'AGENT', 'Verdict agents (priority v2)', :'vd_b') \\g /dev/null")
print('\n'.join(out))
print(f"-- events {len(events)} orgs {len(orgs)} attendance {len(att)} dock users {len(docks)} kanchi calls {n_call} suggestions {n_sug}", file=sys.stderr)
