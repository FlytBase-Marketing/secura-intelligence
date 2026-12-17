"""Fills the fields added for the main page and event page (17 Dec 2026), then sets the starting priority list.
  - Start date / End date from "Dates 2027"; Country from Place
  - Exhibitor list from event-views/exhibitors/*-status.json and gaps/*.json
  - Known partner on organisations from dashboard-rules.json (highlight_known_partners)
  - Event sources from the old events.json (e.v.src), so the event page has its links
  - Starting list (the user's rule): Priority for the events the AI suggests as Secura; every other event Not priority,
    with Decision = Skip where no one decided yet (Kanchi's calls keep her decision)
Prints SQL for db/psql.sh -1 -f -. Safe to re-run: it only writes values that differ.
"""
import glob, json, os, re, subprocess, sys, uuid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); EV = os.path.join(ROOT, 'event-views')
def q(sqltext):
    r = subprocess.run([os.path.join(ROOT, 'db', 'psql.sh'), '-Atc', sqltext], capture_output=True, text=True, check=True)
    return json.loads(r.stdout or 'null')
MON = {m: i + 1 for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split())}
def parse_dates(text):
    """'12–14 Jan' / '5 May' / '31 Jan–3 Feb' -> (start, end) in 2027; anything else -> (None, None)."""
    t = (text or '').strip()
    m = re.fullmatch(r'(\d{1,2})(?:–(\d{1,2}))? ([A-Z][a-z]{2})', t)
    if m and m.group(3) in MON:
        mo = MON[m.group(3)]; return f'2027-{mo:02d}-{int(m.group(1)):02d}', f'2027-{mo:02d}-{int(m.group(2) or m.group(1)):02d}'
    m = re.fullmatch(r'(\d{1,2}) ([A-Z][a-z]{2})–(\d{1,2}) ([A-Z][a-z]{2})', t)
    if m and m.group(2) in MON and m.group(4) in MON:
        return f'2027-{MON[m.group(2)]:02d}-{int(m.group(1)):02d}', f'2027-{MON[m.group(4)]:02d}-{int(m.group(3)):02d}'
    return None, None
CC = {'US': 'US', 'Germany': 'DE', 'UK': 'GB', 'Sweden': 'SE', 'Poland': 'PL', 'Czechia': 'CZ', 'Canada': 'CA', 'Norway': 'NO', 'Italy': 'IT', 'Finland': 'FI',
      'Netherlands': 'NL', 'France': 'FR', 'Denmark': 'DK', 'Portugal': 'PT', 'Austria': 'AT', 'UAE': 'AE', 'Greece': 'GR', 'Malaysia': 'MY', 'Switzerland': 'CH',
      'Saudi Arabia': 'SA', 'Romania': 'RO', 'Australia': 'AU', 'Spain': 'ES', 'Belgium': 'BE', 'Türkiye': 'TR', 'Mexico': 'MX', 'Brazil': 'BR', 'Estonia': 'EE',
      'Ireland': 'IE', 'South Africa': 'ZA', 'China': 'CN', 'India': 'IN', 'Qatar': 'QA', 'Vietnam': 'VN', 'Slovenia': 'SI', 'Taiwan': 'TW', 'Croatia': 'HR', 'Luxembourg': 'LU', 'Finland (ferry to Stockholm)': 'FI'}
def country(place):
    p = (place or '').strip()
    if p in CC: return CC[p]
    parts = p.split(', ')
    return CC.get(parts[-1]) or CC.get(parts[0])   # "Dubai, UAE" or "Croatia, city not announced"

def exhibitor_status(eid):
    f = os.path.join(EV, 'exhibitors', f'{eid}-status.json')
    if os.path.exists(f):
        d = json.load(open(f))
        if d.get('lists'): return 'Read'
        if re.search(r'no (full |public )?(exhibitor|sponsor)? ?list|not public|no exhibitor', d.get('note', ''), re.I): return 'No public list'
    g = os.path.join(EV, 'gaps', f'{eid}.json')
    if os.path.exists(g):
        return 'No public list' if json.load(open(g)) == [] else 'Read'
    return None

events = q("select jsonb_agg(jsonb_build_object('id', id, 'event_id', event_id::int, 'name', name, 'dates', dates_2027, 'place', place, 'decision', decision, 'priority', priority, 'start_date', start_date, 'end_date', end_date, 'country', country, 'exhibitor_list', exhibitor_list)) from data.event where deleted_at is null")
secura = set(q("select coalesce(jsonb_agg(record_id), '[]') from activity.suggestion where object = 'event' and field = 'decision' and status = 'open' and proposed = '\"Secura\"'"))
out = ['\\set ON_ERROR_STOP on']; dq = lambda o: '$J$' + json.dumps(o, ensure_ascii=False) + '$J$::jsonb'
LOAD = 'Load for the event views, 17 Dec 2026'
out.append(f"select start_batch('Event views: dates, countries, exhibitor lists, known partners, sources', 'IMPORT', '{LOAD}') as b \\gset f_")
rows = []; nodate = []; nocc = []
for e in events:
    s, en = parse_dates(e['dates']); cc = country(e['place']); ex = exhibitor_status(e['event_id'])
    if not s: nodate.append(e['dates'])
    if not cc: nocc.append(e['place'])
    new = {'start_date': s, 'end_date': en, 'country': cc, 'exhibitor_list': ex}
    diff = {k: v for k, v in new.items() if v is not None and e.get(k) != v}
    if diff: rows.append({'id': e['id'], **diff})
if rows: out.append(f"select upsert_records('event', {dq(rows)}, 'IMPORT', '{LOAD}', :'f_b') \\g /dev/null")

# known partners: an organisation whose name starts with, or carries in brackets, one of Kanchi's names
kp = json.load(open(os.path.join(EV, 'dashboard-rules.json')))['highlight_known_partners']
orgs = q("select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'kp', known_partner)) from data.org where deleted_at is null")
hit = [o for o in orgs if any(o['name'].lower().startswith(k.lower()) or f'({k.lower()})' in o['name'].lower() for k in kp)]
todo = [{'id': o['id'], 'known_partner': True} for o in hit if o['kp'] is not True]
if todo: out.append(f"select upsert_records('org', {dq(todo)}, 'IMPORT', '{LOAD}', :'f_b') \\g /dev/null")

# event sources from the old events.json verdict research (label, url)
have = q("select coalesce(jsonb_agg(event::text || '|' || coalesce(link, '')), '[]') from data.event_source where deleted_at is null")
by_eid = {e['event_id']: e['id'] for e in events}; srcs = []
NS = uuid.UUID('5ec0a000-0000-4000-8000-000000000002')
for e in json.load(open(os.path.join(EV, 'events.json'))):
    ev = by_eid.get(e.get('id'))
    for s in ((e.get('v') or {}).get('src') or []):
        if ev and isinstance(s, list) and len(s) == 2 and str(s[1]).startswith('http') and f'{ev}|{s[1]}' not in have:
            srcs.append({'id': str(uuid.uuid5(NS, f'{ev}|{s[1]}')), 'name': s[0] or s[1], 'event': ev, 'link': s[1]})
for i in range(0, len(srcs), 300): out.append(f"select upsert_records('event_source', {dq(srcs[i:i+300])}, 'IMPORT', '{LOAD}', :'f_b') \\g /dev/null")

# starting list: only where Priority was never set
WHO = "bhimrao.more (starting list: the events the AI suggests as Secura)"
start = [e for e in events if e['priority'] is None]
if start:
    out.append(f"select start_batch('Starting priority list (user''s rule, 17 Dec 2026)', 'AI_ON_COMMAND', '{WHO}') as b \\gset s_")
    pr = [{'id': e['id'], 'priority': True} for e in start if e['id'] in secura]
    npr = [{'id': e['id'], 'priority': False, **({} if e['decision'] else {'decision': 'Skip'})} for e in start if e['id'] not in secura]
    for chunk in (pr, npr):
        if chunk: out.append(f"select upsert_records('event', {dq(chunk)}, 'AI_ON_COMMAND', '{WHO}', :'s_b', 'Not priority means Skip; Kanchi''s own calls keep her decision') \\g /dev/null")
print('\n'.join(out))
print(f"-- events updated {len(rows)}; no date {len(nodate)}: {sorted(set(nodate))}; no country {len(nocc)}: {sorted(set(nocc))}; known partners {len(hit)}: {[o['name'] for o in hit]}; sources {len(srcs)}; starting list {len(start)}", file=sys.stderr)
