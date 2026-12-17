import os as _os
EVD=_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'..','')  # the event-views folder (was /mnt/project-files/event-views/ on claude.ai)
import json,re
from collections import defaultdict
V=EVD
A=json.load(open('att.json'))['rows']; AL=json.load(open('att.json'))['stats']['aliases']
import unicodedata
def fold(x): return unicodedata.normalize('NFKD',x or '').encode('ascii','ignore').decode()
def nk(x):
    x=fold(x).lower().replace('&','and'); x=re.sub(r'\s*\(.*?\)','',x); return re.sub(r'[^a-z0-9]','',x)
def nk2(x): return re.sub(r'[^a-z0-9]','',re.sub(r'[()]',' ',fold(x).lower().replace('&','and')))
idx=defaultdict(set); idxe=defaultdict(set)
for r in A:
    for n in [r['org']]+[x for x in r['name'].split('; ') if x]:
        k=AL.get(nk(n),nk(n)); idx[(r['ev'],k,r['yr'])].add(r['org']); idxe[r['ev']].add(k); idxe[r['ev']].add(nk2(n))
E=json.load(open(V+'events.json'))
RMI={x['id'] for x in json.load(open(V+'removed-events.json'))['events']}
OF=json.load(open(V+'org-facts.json'))['orgs']
DELK={nk(f['org']) for f in OF if f.get('delete')}
print('deleted orgs still in the master:',sorted({r['org'] for r in A if AL.get(nk(r['org']),nk(r['org'])) in DELK}))
print('removed events with rows in the master:',sorted({r['ev'] for r in A if r['ev'] in RMI}))
fails=[]
# 1 Kanchi's Matches + Competitors: event, org and edition year must all be there
for f,oc,nc in (('matches.json',3,4),('competitors.json',3,4)):
    for r in json.load(open(f))[1:]:
        ev=120 if int(r[0])==116 else int(r[0])
        yr=str(int(r[5])) if r[5] not in ('Not stated',None) else 'Not stated'
        k=AL.get(nk(r[oc]),nk(r[oc]))
        if k in DELK or ev in RMI: continue  # deleted org or removed event, at Kanchi's request
        if not idx.get((ev,k,yr)): fails.append((f,ev,r[oc],yr))
# 2 every org row in the dashboard data (a, x, wn, exs, ks) is present for its event
def present(i,o):
    if i in RMI or AL.get(nk(o),nk(o)) in DELK: return True  # event removed from the master at Kanchi's request
    k=AL.get(nk(o),nk(o)); k2=nk2(o)
    return k in idxe[i] or any(len(k)>=6 and c and (k in c or c in k2) for c in idxe[i])
n2=0
for e in E:
    for f in ('a','x','wn','exs'):
        for r in e.get(f) or []:
            n2+=1
            if not present(e['id'],r[0]): fails.append(('events.json '+f,e['id'],r[0],r[2]))
# 3 deep sweep rows (top 20 sheet): event + org present, with a 2027 row when it says Confirmed 2027
T=json.load(open('top20.json'))[1:]
EN={nk(e['n']):e['id'] for e in E}
for r in T:
    i=EN.get(nk(r[0])) or next((v for k,v in EN.items() if nk(r[0]) in k or k in nk(r[0])),None)
    k=AL.get(nk(r[1]),nk(r[1]))
    if k in DELK or i in RMI: continue  # deleted org or removed event, at Kanchi's request
    if not present(i,r[1]): fails.append(('top20',i,r[1],r[6]))
    elif r[6]=='Confirmed 2027' and not idx.get((i,k,'2027')): fails.append(('top20 2027',i,r[1],r[6]))
print('checked: matches+competitors 638, events.json rows',n2,', deep sweep',len(T)); print('FAILS',len(fails))
for x in fails[:50]: print(x)
# 4 partners tab with years; exhibitor lists; wider net
EN2={}
for e in E: EN2[nk(e['n'])]=e['id']; EN2[nk2(e['n'])]=e['id']
EN2[nk('Emergency Services Show')]=120
def ev_(x):
    k=nk(x); return EN2.get(k) or EN2.get(nk2(x)) or next((v for kk,v in EN2.items() if len(k)>5 and (k in kk or kk in k)),None)
f4=[]
for r in json.load(open(V+'sweep/partners-tab.json')):
    i=ev_(r['ev']); i=120 if i==116 else i; k=AL.get(nk(r['p']),nk(r['p']))
    if i in RMI or k in DELK: continue  # removed event or deleted org, at Kanchi's request
    if not idx.get((i,k,str(int(r['ed'])))): f4.append(('partners',r['ev'],r['p'],r['ed']))
import glob,os
for p in glob.glob(V+'exhibitors/*.json'):
    if p.endswith('-status.json'): continue
    n=os.path.basename(p)[:-5]; i=60 if n=='xpo_us' else int(n)
    for r in json.load(open(p)):
        if AL.get(nk(r['org']),nk(r['org'])) in DELK: continue
        if not present(i,r['org']): f4.append(('exhibitors',i,r['org']))
        elif r['status']=='c' and not idx.get((i,AL.get(nk(r['org']),nk(r['org'])),'2027')): f4.append(('exhibitors 2027',i,r['org']))
for w in (l.rstrip('\n').split('\t') for l in open(V+'wn.tsv') if l.strip()):
    if not present(ev_(w[0]),w[1]): f4.append(('wn',w[0],w[1]))
for r in json.load(open(V+'sweep/b1rows.json'))['rows']:
    if not present(ev_(r[0]),r[2]): f4.append(('b1',r[0],r[2]))
print('partners/exhibitors/wider-net FAILS',len(f4)); [print(x) for x in f4[:30]]
for r in A:
    if (r['event'],r['org']) in [('Intersec Global','Johnson Controls'),('ACA Winter Conference','Genetec'),('IACP Annual Conference','Axon'),('IACP Annual Conference','DJI')]: print(r['event'],r['org'],r['yr'],r['st'],r['role'],'|',r['srcs'],'|',r['name'])
# 5 gap research, extra research and the raw exhibitor sweep: event + org (+ year where given)
f5=[];n5=0
def yk(y): return str(int(float(y))) if re.fullmatch(r'\d{4}(\.0)?',str(y or '')) else None
for p in sorted(glob.glob(V+'gaps/*.json')):
    if p.endswith('-status.json'): continue
    i=int(os.path.basename(p)[:-5])
    for r in json.load(open(p)):
        n5+=1; k=AL.get(nk(r['org']),nk(r['org'])); y=yk(r.get('year'))
        if k in DELK or i in RMI: continue  # deleted org or removed event, at Kanchi's request
        if not present(i,r['org']) or (y and not idx.get((i,k,y))): f5.append(('gaps',i,r['org'],r.get('year')))
for p in sorted(glob.glob(V+'extra/*.json')):
    for r in json.load(open(p)):
        n5+=1; i=120 if int(r['event'])==116 else int(r['event']); k=AL.get(nk(r['org']),nk(r['org'])); y=yk(r.get('year'))
        if k in DELK or i in RMI: continue  # deleted org or removed event, at Kanchi's request
        if not present(i,r['org']) or (y and not idx.get((i,k,y))): f5.append(('extra',i,r['org'],r.get('year')))
for f in ['exh-nordic','exh-secshows']:
    for r in json.load(open(V+f'deep/{f}.json'))['rows']:
        if AL.get(nk(r['company']),nk(r['company'])) in DELK: continue
        n5+=1; i=ev_(r['event']) if not isinstance(r['event'],(int,float)) else int(r['event']); i=120 if i==116 else i
        k=AL.get(nk(r['company']),nk(r['company'])); y=yk(r.get('year'))
        if not present(i,r['company']) or (y and not idx.get((i,k,y))): f5.append(('exh raw',i,r['company'],r.get('year')))
# 6 org facts: every row of an org in org-facts.json carries its type
TY={'dronetech':'Drone industry tech','ps':'Police & public safety','secco':'Security company','ent':'Enterprise security','gov':'Government','lead':'Lead','partner':'Regional partner','stpartner':'Security industry tech partner','dtpartner':'Drone industry tech partner','comp':'Drone competitor','cuas':'Counter-drone','sectech':'Security tech'}
for f in json.load(open(V+'org-facts.json'))['orgs']:
    if not f.get('type'): continue
    for r in A:
        if AL.get(nk(r['org']),nk(r['org']))==nk(f['org']) and r['typ']!=TY.get(f['type'],f['type']): f5.append(('org type',r['ev'],r['org'],r['typ']))
print('gaps/extra/raw exhibitor rows checked',n5,'; FAILS',len(f5)); [print(x) for x in f5[:30]]
# 7 wrong labels listed under "replaces" in org-facts.json appear nowhere in the master rows
BAD={w.lower() for f in OF for w in f.get('replaces',[])}
f7=[(r['ev'],r['org'],r['name']) for r in A if r['org'].lower() in BAD or any(x.lower() in BAD for x in r['name'].split('; '))]
print('wrong labels still present:',len(f7)); [print(x) for x in f7[:10]]
# 8 edition years: a "Confirmed 2027" row whose own evidence names only earlier years is wrong (Kanchi, 16 Dec:
#   Taryn Evans was shown as Confirmed 2027 at ETS from the 2026 speaker page), and within one event every
#   "Last edition" row should name the same year
f8=[]
for r in A:
    t=' '.join([r['link'],r['note'],r['person']])
    ys=set(re.findall(r'20(?:1\d|2[0-6])',t))
    if r['st']=='Confirmed 2027' and ys and '2027' not in t and not re.search(r'27\.mapyourshow|isc27|gsx27',r['link']) and not re.search(r'also (exhibited|spoke|listed)',t,re.I): f8.append(('2027 row, evidence says',sorted(ys),r['ev'],r['org'],r['link'][:80]))
LE8=defaultdict(set)
for r in A:
    if r['st']=='Last edition' and re.fullmatch(r'20\d\d',r['yr']): LE8[r['ev']].add(r['yr'])
f8b=[(i,sorted(v)) for i,v in LE8.items() if len(v)>1]
print('edition-year checks: Confirmed 2027 with older evidence',len(f8),'; events with two different last editions',f8b); [print(x) for x in f8[:20]]
