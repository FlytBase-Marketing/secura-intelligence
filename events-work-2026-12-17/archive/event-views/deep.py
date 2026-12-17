"""Add the top-20 deep buyer sweep (16 Dec) to events.json as wider-net (wn) rows.

usage: python3 deep.py events.json deep_dir
Same rules as batch 1: Confirmed 2027 = c, Last edition = l, Older edition and Inferred = i.
Rows typed 'Other' (drone vendors, associations) stay in the Sheet only.
Dock findings go to e.ac as grey-text signals ('dock', 'plan', 'drone'), never as verified.
Follow-up checks marked UNVERIFIED are skipped. The score formula is not touched.
"""
import json, re, sys, os

ev_path, ddir = sys.argv[1], sys.argv[2]
EV = json.load(open(ev_path))
BYN = {e['n']: e for e in EV}
R = []
for f in ['us-events', 'uk-events-a', 'uk-events-b', 'nordic-europe', 'me-italy']:
    R += json.load(open(os.path.join(ddir, f + '.json')))
FU = json.load(open(os.path.join(ddir, 'followup.json')))
FUD = {d['org']: d for d in FU['docks'] if 'UNVERIFIED' not in d['evidence']}
FUR = {d['org']: d for d in FU['revenue']}

TYPE = {'Police': 'police', 'Fire/EMS': 'police', 'Public safety other': 'police', 'Government': 'gov',
        'Critical infrastructure': 'enterprise', 'Enterprise': 'enterprise', 'Security company': 'secco'}
ST = {'Confirmed 2027': 'c', 'Last edition': 'l', 'Older edition': 'i', 'Inferred': 'i'}
ROLE = {'Speaker': 'Speaker', 'Exhibitor': 'Exhibitor', 'Sponsor': 'Sponsor', 'Attendee': 'Attending',
        'Delegation': 'Delegation', 'Organiser/partner': 'Organiser'}
DOCK = {'Has dock': ('dock', 'Has a dock or DFR programme (research 16 Dec, not a verified DJI dock)'),
        'Dock trial or planned': ('plan', 'Dock trial or plan (research 16 Dec)'),
        'Drone programme, no dock found': ('drone', 'Drone programme, no dock found (research 16 Dec)')}

def norm(s):
    return re.sub(r'[^a-z0-9]', '', re.sub(r'\(.*?\)', '', s.lower()))

added = skipped_other = dupes = docks = 0
per = {}
for r in R:
    e = BYN[r['event']]
    if r['type'] not in TYPE:
        skipped_other += 1
        continue
    have = {norm(x[0]) for x in e['a'] + e['x'] + e['wn']} | {norm(x[1]) for x in e.get('ac', [])}
    k = norm(r['org'])
    if k in have or any(len(h) > 5 and (h in k or k in h) for h in have):
        dupes += 1
        continue
    note = f"{r['role_at_event']}, {r['status'].lower()}: {r['evidence']}"
    rv = FUR.get(r['org'], {})
    big = r.get('revenue_50m_plus') if r.get('revenue_50m_plus') is not None else rv.get('revenue_50m_plus')
    if r['type'] == 'Security company' and big:
        note += ' Revenue $50m+ (estimate).'
    e['wn'].append([r['org'], TYPE[r['type']], ST[r['status']], r['person'] or '', note,
                    ROLE.get(r['role_at_event'], ''), r['source']])
    added += 1
    per[e['n']] = per.get(e['n'], 0) + 1
    d = FUD.get(r['org'])
    dk, src = (d['dock'], d['source']) if d else (r['dock'], r.get('dock_source') or '')
    if dk in DOCK and src.startswith('http'):
        e.setdefault('ac', []).append([DOCK[dk][0], r['org'], DOCK[dk][1], src])
        docks += 1

json.dump(EV, open(ev_path, 'w'), ensure_ascii=False)
print(json.dumps({'added': added, 'other_skipped': skipped_other, 'already_there': dupes, 'dock_signals': docks}))
for n, c in sorted(per.items(), key=lambda x: -x[1]):
    print(c, n)
