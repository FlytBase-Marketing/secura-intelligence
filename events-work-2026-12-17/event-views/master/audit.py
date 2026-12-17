import os as _os
EVD=_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'..','')  # the event-views folder (was /mnt/project-files/event-views/ on claude.ai)
import json,re,glob,sys,csv
from collections import defaultdict,Counter
EVD=EVD
E=json.load(open(EVD+'events.json'))
def nk(x):
    x=(x or '').lower().replace('&','and')
    x=re.sub(r'\s*\(.*?\)','',x)
    return re.sub(r'[^a-z0-9]','',x)
def nk2(x):  # inside parentheses too
    return re.sub(r'[^a-z0-9]','',re.sub(r'[()]',' ',(x or '').lower().replace('&','and')))
EN={}
for e in E:
    EN[nk(e['n'])]=e['id']; EN[nk2(e['n'])]=e['id']
EN[nk('Emergency Services Show')]=120
def eid(name):
    k=nk(name)
    if k in EN: return EN[k]
    k2=nk2(name)
    if k2 in EN: return EN[k2]
    for kk,i in EN.items():
        if len(k)>5 and (k in kk or kk in k): return i
    return None
POOL=defaultdict(set)
for e in E:
    for f in ('a','x','wn','exs'):
        for r in e.get(f) or []: POOL[e['id']].add(r[0])
    for r in e.get('ac') or []: POOL[e['id']].add(r[1])
    for r in e.get('dk') or []: POOL[e['id']].update([r[0],r[1]])
    for r in e.get('ks') or []: POOL[e['id']].add(r[0])
PK={i:[(nk(o),nk2(o),o) for o in s] for i,s in POOL.items()}
def found(i,org):
    a,b=nk(org),nk2(org)
    if not a: return True
    for x,y,o in PK.get(i,[]):
        if a==x or b==y or (len(a)>=6 and (a in y or x in b)) : return True
    return False
miss=defaultdict(list);tot=Counter();noev=Counter()
def chk(src,ev,org,extra=''):
    tot[src]+=1
    i=eid(ev) if not isinstance(ev,int) else ev
    if i is None: noev[(src,ev)]+=1; return
    if not found(i,org): miss[src].append((ev,org,extra))
for f in ['me-italy','nordic-europe','uk-events-a','uk-events-b','us-events']:
    for r in json.load(open(EVD+f'deep/{f}.json')): chk('deep sweep',r['event'],r['org'],r.get('status','')+' | '+r.get('type',''))
for k,v in json.load(open(EVD+'deep/known.json')).items():
    for o in v.get('known',[]): chk('deep known',v['id'],o)
for f in ['exh-nordic','exh-secshows']:
    for r in json.load(open(EVD+f'deep/{f}.json'))['rows']: chk('deep exhibitor sweep',r['event'],r['company'],f"{r.get('year')} {r.get('tag')}")
for p in glob.glob(EVD+'exhibitors/*.json'):
    if 'status' in p: continue
    n=p.split('/')[-1][:-5]
    i=60 if n=='xpo_us' else int(n)
    for r in json.load(open(p)): chk('exhibitor lists',i,r['org'],r.get('status',''))
for r in json.load(open(EVD+'sweep/b1rows.json'))['rows']: chk('wider-net batch 1',r[0],r[2],r[6])
for line in open(EVD+'wn.tsv'):
    p=line.rstrip('\n').split('\t')
    if len(p)>1: chk('wider-net Jan-Mar',p[0],p[1],p[-1])
for r in json.load(open(EVD+'sweep/partners-tab.json')):
    if r.get('cnt'): chk('partners tab (counted)',r['ev'],r['p'],r.get('st'))
    else: chk('partners tab (not counted)',r['ev'],r['p'],r.get('st'))
print('TOTAL checked',dict(tot))
print('MISSING',{k:len(v) for k,v in miss.items()})
print('EVENT NOT FOUND',dict(noev))
json.dump({k:v for k,v in miss.items()},open(EVD+'master/audit-out/miss.json','w'),ensure_ascii=False,indent=1)
for k,v in miss.items():
    print('\n==',k)
    for x in v[:40]: print('  ',x)

# ---- Sheets (Kanchi's master: Matches, Competitors; wider-net: Top 20 buyers found)
miss2=defaultdict(list); tot2=Counter()
def chk2(src,ev,org,alt,extra):
    tot2[src]+=1
    i=int(ev) if isinstance(ev,(int,float)) else eid(ev)
    if i==116: i=120
    if i is None: noev[(src,ev)]+=1; return
    if not (found(i,org) or (alt and found(i,alt))): miss2[src].append((i,org,alt,extra))
for r in json.load(open(EVD+'master/audit-out/matches.json'))[1:]:
    chk2('Kanchi sheet: Matches',r[0],r[3],r[4],f'{r[5]} {r[6]} {r[8]}')
for r in json.load(open(EVD+'master/audit-out/competitors.json'))[1:]:
    chk2('Kanchi sheet: Competitors',r[0],r[3],r[4],f'{r[5]} {r[6]} {r[8]}')
for r in json.load(open(EVD+'master/audit-out/top20.json'))[1:]:
    chk2('Wider-net sheet: Top 20 buyers',r[0],r[1],None,f'{r[6]} | {r[2]}')
print('\nSHEETS checked',dict(tot2)); print('SHEETS MISSING',{k:len(v) for k,v in miss2.items()})
for k,v in miss2.items():
    print('\n==',k)
    for x in v[:60]: print('  ',x)
json.dump({k:v for k,v in miss2.items()},open(EVD+'master/audit-out/miss2.json','w'),ensure_ascii=False,indent=1)
