"""Append rows to gaps/<id>.json (dedupe on org+year+role). Usage: python3 add.py <id> < rows.tsv
TSV columns: org, type, year, status, role, person, source"""
import json,sys,os
eid=sys.argv[1]; p=os.path.join(os.path.dirname(os.path.abspath(__file__)),f'{eid}.json')
rows=json.load(open(p)) if os.path.exists(p) else []
seen={(r['org'],str(r['year']),r['role']) for r in rows}
T={'Police & public safety','Security company','Enterprise security','Government','Partner','Security tech','Drone competitor','Counter-drone','DJI and dealers','Other'}
S={'Confirmed 2027','Last edition','Older edition','Noted, not counted','Inferred'}
n=0
for line in sys.stdin:
    if not line.strip(): continue
    f=[x.strip() for x in line.rstrip('\n').split('\t')]
    f+=['']*(7-len(f))
    r=dict(zip(['org','type','year','status','role','person','source'],f[:7]))
    assert r['type'] in T, r; assert r['status'] in S, r; assert r['source'].startswith('http'), r
    r['year']=int(r['year']) if r['year'].isdigit() else r['year']
    k=(r['org'],str(r['year']),r['role'])
    if k in seen: continue
    seen.add(k); rows.append(r); n+=1
json.dump(rows,open(p,'w'),ensure_ascii=False,indent=1)
print(eid,'added',n,'total',len(rows))
