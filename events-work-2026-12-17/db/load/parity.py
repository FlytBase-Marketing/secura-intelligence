"""Parity check: the events database against the handed-over master.xlsx. Usage: db/load/parity.py (needs db/psql.sh)."""
import json, os, re, subprocess, sys
import openpyxl
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def q(sqltext):
    r = subprocess.run([os.path.join(ROOT, 'db', 'psql.sh'), '-Atc', sqltext], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)
wb = openpyxl.load_workbook(os.path.join(ROOT, 'event-views', 'master', 'master.xlsx'), read_only=True)
def tab(n):
    rows = list(wb[n].iter_rows(values_only=True)); return [dict(zip(rows[0], r)) for r in rows[1:]]
c = lambda v: '' if v is None else str(v).strip()
def link(v):
    m = re.match(r'^\[(.*?)\]\((.*?)\)$', c(v)); return m.group(2) if m else c(v)
ok = True
def check(name, a, b):
    global ok
    same = sorted(a) == sorted(b); ok &= same
    print(('OK  ' if same else 'FAIL'), name, len(a), 'in Sheet,', len(b), 'in database', '' if same else f'| only Sheet {len(set(a)-set(b))}, only database {len(set(b)-set(a))}')
att_s = [(c(r['Organisation']), c(r['Event']), c(r['Edition year']), c(r['Status']), c(r['Role']), c(r['Person or stand']), c(r['Name at the event']),
          c(r['Dock or drone note']), c(r['Found in']), link(r['Source link']), c(r['Note'])) for r in tab('Attendance')]
att_d = [tuple(x) for x in q("""select jsonb_agg(jsonb_build_array(o.name, e.name, coalesce(a.edition_year,''), coalesce(a.status,''), coalesce(a.role,''),
  coalesce(a.person_or_stand,''), coalesce(a.name_at_the_event,''), coalesce(a.dock_or_drone_note,''), coalesce(a.found_in,''), coalesce(a.source_link,''), coalesce(a.note,'')))
  from data.attendance a join data.org o on o.id = a.org join data.event e on e.id = a.event where a.deleted_at is null""")]
check('Attendance rows', att_s, att_d)
org_s = [(c(r['Organisation']), c(r['Type']), c(r['DJI dock']), c(r['Dock brand']), c(r['Annual revenue']), c(r['Revenue source'])) for r in tab('Orgs')]
org_d = [tuple(x) for x in q("select jsonb_agg(jsonb_build_array(name, coalesce(type,''), coalesce(dji_dock,''), coalesce(dock_brand,''), coalesce(annual_revenue,''), coalesce(revenue_source,''))) from data.org where deleted_at is null")]
check('Organisations', org_s, org_d)
ev_s = [(c(r['Event']), c(r['Dates 2027']), c(r['Place']), c(r['Region']), int(r['Event ID'])) for r in tab('Events')]
ev_d = [tuple(x) for x in q("select jsonb_agg(jsonb_build_array(name, coalesce(dates_2027,''), coalesce(place,''), coalesce(region,''), event_id::int)) from data.event where deleted_at is null")]
check('Events', ev_s, ev_d)
dk_s = sorted({c(r['Organisation']) for r in tab('Dock users')})
dk_d = q("select jsonb_agg(name) from data.dock_user where deleted_at is null")
check('Dock accounts', dk_s, dk_d)
# the Sheet's Dock users tab (one row per dock account x event) rebuilt from the database
du_s = sorted((c(r['Organisation']), c(r['Event'])) for r in tab('Dock users') if c(r['Event']) != 'No listed event found')
verd = json.load(open(os.path.join(ROOT, 'event-views', 'priority', 'v2', 'verdicts.json')))
v_d = q("""select jsonb_agg(jsonb_build_array(e.event_id::int, coalesce(e.decision, s.proposed #>> '{}'))) from data.event e
           left join activity.suggestion s on s.record_id = e.id and s.field = 'decision' and s.status = 'open'""")
check('Verdicts (decision or open suggestion)', [(int(v['id']), v['verdict']) for v in verd], [tuple(x) for x in v_d])
sys.exit(0 if ok else 1)
