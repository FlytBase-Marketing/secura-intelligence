import json,re,sys
d=json.load(open('/tmp/w/data.json'))
E=d['2027 events'];M=d['Matches'];C=d['Competitors']
wn=json.load(open('/tmp/w/wn.json'))
MON={m:i+1 for i,m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split())}
LM={'january':1,'april':4,'october':10,'autumn':10}
def month(s):
    s=str(s)
    mm=re.search(r'(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)',s)
    if mm: return MON[mm.group(1)]
    for k,v in LM.items():
        if k in s.lower(): return v
    return 0
REG={'US':'North America','Canada':'North America','Mexico':'North America','Brazil':'Latin America',
 'UAE':'Middle East','Qatar':'Middle East','Saudi Arabia':'Middle East','Türkiye':'Middle East',
 'Malaysia':'Asia Pacific','Taiwan':'Asia Pacific','China':'Asia Pacific','India':'Asia Pacific','Vietnam':'Asia Pacific','Australia':'Asia Pacific',
 'South Africa':'Africa'}
def country(city):
    c=city.split(',')[-1].strip()
    c=re.sub(r' \(.*','',c)
    if 'Andorra' in c: c='Spain'
    if c=='City not announced': c='Adriatic'
    for k in ['Netherlands','Croatia','Switzerland','Italy','Estonia']:
        if c.startswith(k) or city.startswith(k): c=k
    if c in ('Salzburg','Lower Austria and Burgenland') or 'Burgenland' in city: c='Austria'
    return c
def dlev(t):
    t=str(t or '')
    if t.startswith('The whole event is about counter'): return 2
    if t.startswith('The whole event'): return 3
    n=re.match(r'(\d+)',t)
    if n:
        n=int(n.group(1)); return 2 if n>=3 else 1
    if re.search(r'\b(\d+) (found )?in 20(26|27)',t): return 1
    return 0
def kn(w):
    w=str(w or '')
    if w.startswith('Yes'): return 2
    if w.startswith(('Partly','Also')): return 1
    if w.startswith('Maybe'): return .5
    return 0
ST={'Confirmed 2027':'c','Last edition':'l','Older edition':'o','Noted, not counted':'n','Inferred':'i','Not found here':'x'}
LT={'Police & public safety':'police','Security companies':'secco','Partners & customers':'partner','Leads':'lead','Other Secura partners':'secura'}
CT={'Drone competitors':'drone','Counter-drone and detection':'cuas','Security tech companies':'sectech','DJI and its dealers':'dji'}
WT={'Police':'police','Public safety':'police','Government':'gov','International body':'gov','Critical infrastructure':'enterprise','Enterprise':'enterprise','Major events':'enterprise','Security company':'secco','Possible partner':'partner'}
evs=[]
byname={}
for r in E[1:]:
    num=int(r[0]); city=r[3] or ''
    co=country(city); reg=REG.get(co,'Europe')
    notes=r[22] or ''
    e=dict(id=num,n=r[1],d=str(r[2]).lstrip("'"),m=month(r[2]),c=city.lstrip("'"),co=co,r=reg,
      what=r[11],ds=r[12],dl=dlev(r[12]),w=r[21],k=kn(r[21]),kp=r[20],nt=notes,cpl=r[23],todo=r[24],src=r[25],
      def_=1 if re.search(r'not the main persona|Mostly defence|Defence and aviation|Navy audience|Defence policy',notes+str(r[11])) else 0,
      neg=1 if re.search(r'not worth it',notes) else 0,
      a=[],x=[],wn=[])
    evs.append(e); byname[r[1]]=e
idmap={e['id']:e for e in evs}
for r in M[1:]:
    e=idmap.get(int(r[0]))
    if not e: continue
    e['a'].append([r[3],LT[r[2]],ST.get(r[8],'n'),r[6] or '',int(r[9] or 0)])
for r in C[1:]:
    e=idmap.get(int(r[0]))
    if not e: continue
    e['x'].append([r[3],CT[r[2]],ST.get(r[8],'n'),int(r[9] or 0)])
alias={'Civil Protection Research Congress':'Civil Protection Research Congress','BAPCO':'BAPCO'}
for row in wn:
    ev=row[0]
    e=byname.get(ev) or next((x for x in evs if x['n'].startswith(ev) or ev.startswith(x['n'])),None)
    if not e: print('NO MATCH',ev,file=sys.stderr); continue
    e['wn'].append([row[2],WT.get(row[3],'gov'),ST.get(row[6],'n'),row[4] if row[4] not in ('Not named','None') else '',row[5]])
for e in evs:
    if 'def_' in e: e['df']=e.pop('def_')
open('/tmp/w/events.json','w').write(json.dumps(evs,ensure_ascii=False,separators=(',',':')))
print(len(evs), len(json.dumps(evs)))
