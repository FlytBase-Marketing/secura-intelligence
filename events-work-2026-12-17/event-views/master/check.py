"""Pre-publish checks + 'what changed' report for events.json.
Usage: python3 check.py events.json [baseline.json]
Exit 1 (block publish) on any FAIL. WARN lines are shown but don't block."""
import json,sys,re,os
from collections import defaultdict
H=os.path.dirname(os.path.abspath(__file__))
R=json.load(open(os.path.join(H,'data-checks.json')))
E=json.load(open(sys.argv[1]))
B=json.load(open(sys.argv[2])) if len(sys.argv)>2 and os.path.exists(sys.argv[2]) else None
fails=[];warns=[]
F=lambda m:fails.append(m); W=lambda m:warns.append(m)
nk=lambda x:re.sub(r'[^a-z0-9]','',re.sub(r'\s*\(.*?\)','',(x or '').lower()))
ST=set(R['status_codes'])
CATS=set(R['categories']['buyers'])|set(R['categories']['ecosystem'])|{'secura','enterprise','fire','infra','other','integ'}
ids=sorted(e['id'] for e in E)
if ids!=R['event_ids_frozen']:
    a=set(ids)-set(R['event_ids_frozen']); r=set(R['event_ids_frozen'])-set(ids)
    F(f'Event list changed: added {sorted(a)} removed {sorted(r)} (Kanchi: no new events)')
OV={}  # org facts are checked against the org list, not rules
for e in E:
    n=f"{e['n']} ({e['id']})"
    cats=defaultdict(set)
    for f,ci,si in (('a',1,2),('x',1,2),('wn',1,2),('exs',1,2)):
        for row in e.get(f) or []:
            org,cat,st=row[0],row[ci],row[si]
            if st not in ST: F(f'{n}: {f} row "{org}" has unknown status "{st}"')
            if cat not in CATS: W(f'{n}: {f} row "{org}" has category "{cat}" not in the fixed list')
            cats[nk(org)].add((cat,org))
            o=OV.get(nk(org))
            if o and cat!=o['category'] and cat not in o.get('also_ok',[]) and not (o['category']=='ent' and cat=='enterprise'):
                F(f'{n}: "{org}" is "{cat}" in {f}, rules say {o["category"]} ({o["why"][:40]}…)')
    for k,v in cats.items():
        c={x[0] for x in v}-{'secura'}
        c={'ent' if x=='enterprise' else x for x in c}
        if c=={'dji','partner'}: continue
        if len(c)>1: W(f'{n}: "{sorted(v)[0][1]}" has two categories {sorted(c)}')
    for d in e.get('dk') or []:
        if len(d)<8: F(f'{n}: dock row "{d[0]}" is missing brand/DJI fields'); continue
        b=(d[6] or '').lower()
        if d[7] and not (b.startswith('dji') or b=='' ): F(f'{n}: "{d[0]}" is green but brand is {d[6]}')
        if not d[7] and b.startswith('dji'): W(f'{n}: "{d[0]}" brand DJI but not green')
# what changed
chg=[]
if B:
    BE={e['id']:e for e in B}
    def rows(e):
        out={}
        for f in ('a','x','wn'):
            for r in e.get(f) or []: out[(nk(r[0]),f)]=(r[0],r[1],r[2])
        return out
    for e in E:
        b=BE.get(e['id'])
        if not b: continue
        o,nw=rows(b),rows(e); add=[nw[k] for k in nw if k not in o]; rem=[o[k] for k in o if k not in nw]
        mod=[(o[k],nw[k]) for k in nw if k in o and o[k]!=nw[k]]
        dko={x[0]:x[7] if len(x)>7 else None for x in b.get('dk') or []}; dkn={x[0]:x[7] for x in e.get('dk') or [] if len(x)>7}
        dch=[(k,dko.get(k),v) for k,v in dkn.items() if dko.get(k) is not None and dko.get(k)!=v]
        if add or rem or mod or dch:
            s=f"{e['n']}: +{len(add)} rows, -{len(rem)} rows, {len(mod)} changed"
            ex=[f'{a[0]} ({a[1]},{a[2]})' for a in add[:4]]+[f'{m[0][0]}: {m[0][1]},{m[0][2]} → {m[1][1]},{m[1][2]}' for m in mod[:4]]+[f'dock {k}: {"green" if v else "grey"}' for k,_,v in dch[:3]]
            chg.append(s+('. e.g. '+'; '.join(ex) if ex else ''))
print(f'FAIL {len(fails)}'); [print(' ✗',x) for x in fails[:60]]
print(f'WARN {len(warns)}'); [print(' !',x) for x in warns[:60]]
print(f'CHANGED {len(chg)} events'); [print(' •',x) for x in chg[:60]]
sys.exit(1 if fails else 0)
