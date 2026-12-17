"""Build the master attendance data: one row per organisation x event x edition year, from EVERY source.
Usage: python3 build_master.py <sheet-exports-dir> <clean.json> <out.json>
sheet-exports-dir holds matches.json, competitors.json, top20.json (read from the two Claude Sheets)."""
import os as _os
EVD=_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'..','')  # the event-views folder (was /mnt/project-files/event-views/ on claude.ai)
import json,re,glob,sys,os
from collections import defaultdict,Counter
V=EVD
SX,CP,OUT=sys.argv[1:4]
E=json.load(open(V+'events.json')); EV={e['id']:e for e in E}; C=json.load(open(CP))
import unicodedata
def fold(x): return unicodedata.normalize('NFKD',x or '').encode('ascii','ignore').decode()  # Oesía = Oesia, Försvarsmakten = Forsvarsmakten
def nk(x):
    x=fold(x).lower().replace('&','and'); x=re.sub(r'\s*\(.*?\)','',x); return re.sub(r'[^a-z0-9]','',x)
def nk2(x): return re.sub(r'[^a-z0-9]','',re.sub(r'[()]',' ',fold(x).lower().replace('&','and')))
EN={}
for e in E: EN[nk(e['n'])]=e['id']; EN[nk2(e['n'])]=e['id']
EN[nk('Emergency Services Show')]=120
def eid(x):
    if isinstance(x,(int,float)): return 120 if int(x)==116 else int(x)
    k=nk(x)
    if k in EN: return EN[k]
    if nk2(x) in EN: return EN[nk2(x)]
    for kk,i in EN.items():
        if len(k)>5 and (k in kk or kk in k): return i
    raise SystemExit('Unknown event: '+str(x))
Y=lambda t:(re.findall(r'20[12]\d',str(t or '')) or [None])[0]
ST={'Confirmed 2027':'Confirmed 2027','Last edition':'Last edition','Older edition':'Older edition','Earlier edition':'Older edition',
    'Noted, not counted':'Noted, not counted','Inferred':'Inferred','Needs check':'Needs check','c':'Confirmed 2027','l':'Last edition','o':'Older edition','i':'Inferred','n':'Noted, not counted'}
LASTED='?last'  # 'Last edition' with no year in the source: set later to that event's last-edition year, never guessed
def year(st,*txt,ed=None):
    if ed not in (None,'','Not stated'):
        try: return str(int(float(ed)))
        except: pass
    st=ST.get(st,st)
    if st=='Confirmed 2027': return '2027'
    if st=='Inferred': return 'Inferred'
    y=next((Y(t) for t in txt if Y(t)),None)
    if st=='Last edition' and y:  # "spoke in 2025 and 2026" -> 2026, the latest edition named (never past 2026)
        t_=next(t for t in txt if Y(t)); ys=[x for x in re.findall(r'20[12]\d',str(t_)) if x<='2026']
        if ys: y=max(ys)
    if y: return y
    return {'Last edition':LASTED,'Older edition':'Older','Noted, not counted':'Not stated'}.get(st,'Not stated')
# Org facts (../org-facts.json): wrong labels are renamed to the real organisation before anything else
FACTS=json.load(open(V+'org-facts.json'))['orgs']
RENAME={nk(w):f['org'] for f in FACTS for w in f.get('replaces',[])}
R=[]
def add(src,ev,org,st,yr,role='',person='',name='',typ='',link='',note='',extra=None):
    org=RENAME.get(nk(org),org); name='' if nk(name) in RENAME else name
    R.append(dict(src=src,ev=eid(ev),org=(org or '').strip(),st=ST.get(st,st),yr=yr,role=role or '',person=person or '',name=name or '',typ=typ or '',link=link or '',note=note or '',x=extra or {}))
# 1 Kanchi's master sheet: Matches, Competitors, Partners
for r in json.load(open(SX+'/matches.json'))[1:]:
    add("Your sheet: Matches",r[0],r[3],r[8],year(r[8],ed=r[5]),r[6],r[7],r[4],r[2],r[11],r[10])
for r in json.load(open(SX+'/competitors.json'))[1:]:
    add("Your sheet: Competitors",r[0],r[3],r[8],year(r[8],ed=r[5]),r[6],r[7],r[4],r[2],r[12],r[11])
for r in json.load(open(V+'sweep/partners-tab.json')):
    add("Your sheet: Partners",r['ev'],r['p'],r['st'],year(r['st'],ed=r['ed']),r['how'],r['person'],'','Partner ('+r['t']+')',r['url'],r['note'])
# 2 Deep buyer sweep (top 20 + BAPCO) and its follow-up
for r in json.load(open(SX+'/top20.json'))[1:]:
    add("Deep sweep: top 20 buyers",r[0],r[1],r[6],year(r[6],r[13]),r[5],r[4],'',r[2],r[14],r[13],{'dock':r[7],'si':r[8],'rev':r[9],'50m':r[10],'country':r[3]})
# 3 Exhibitor and sponsor lists
for p in sorted(glob.glob(V+'exhibitors/*.json')):
    if p.endswith('-status.json'): continue
    n=os.path.basename(p)[:-5]; i=60 if n=='xpo_us' else int(n)
    for r in json.load(open(p)): add("Exhibitor lists (top 20)",i,r['org'],r['status'],year(r['status'],r.get('role')),r.get('role'),'','',r.get('kind'),r.get('src'))
for f in ['exh-nordic','exh-secshows']:
    for r in json.load(open(V+f'deep/{f}.json'))['rows']:
        add("Exhibitor sweep (raw)",r['event'],r['company'],'Confirmed 2027' if str(r['year'])=='2027' else 'Last edition',str(r['year']),r.get('role'),r.get('stand'),'',r.get('tag'),r.get('source'),r.get('note'))
# 4 Wider-net sweeps
WNE=json.load(open(SX+'/wider-jan-mar-evidence.json'))['rows']  # Evidence + Source columns of the wider-net Sheet, same row order as wn.tsv
WNT=[l.rstrip('\n').split('\t') for l in open(V+'wn.tsv') if l.strip()]
assert len(WNE)==len(WNT) and all(nk(a[0])[:6]==nk(b[0])[:6] and a[4]==b[2] for a,b in zip(WNT,WNE)), 'wn.tsv and its evidence file are out of step'
for w,ev_ in zip(WNT,WNE):
    add("Wider net: Jan–Mar",w[0],w[1],w[4],year(w[4],ev_[3],w[3]),'',w[3],'',w[2],ev_[4],ev_[3])
for r in json.load(open(V+'sweep/b1rows.json'))['rows']:
    add("Wider net: batch 1",r[0],r[2],r[6],year(r[6] if r[6]!='Earlier edition' else 'Older edition',r[7]),'',r[4],'',r[3],r[8])
# 4b Gap research (gaps/<id>.json) and extra research files (extra/*.json, rows carry "event")
for p in sorted(glob.glob(V+'gaps/*.json')):
    if p.endswith('-status.json'): continue
    i=int(os.path.basename(p)[:-5])
    for r in json.load(open(p)): add('Gap research',i,r['org'],r['status'],str(r.get('year') or year(r['status'])),r.get('role'),r.get('person'),'',r.get('type'),r.get('source'),r.get('note'))
for p in sorted(glob.glob(V+'extra/*.json')):
    for r in json.load(open(p)): add('Extra research: '+os.path.basename(p)[:-5],r['event'],r['org'],r['status'],str(r.get('year') or year(r['status'])),r.get('role'),r.get('person'),r.get('name'),r.get('type'),r.get('source'),r.get('note'))
# 5 Everything else already in the dashboard data (research.py, ets.py, lis.py, deck, key people, etc.)
# A leftover row is skipped only if the same org is already there for the same kind of edition:
# a dated past-edition row is not hidden by a 2027 row of the same org (16 Dec: ETS 2027 floor plan rows were hiding 2026 rows).
cov=defaultdict(dict)
def ekind(yr): return '2027' if str(yr)=='2027' else 'past'
for r in R:
    for n_ in (nk(r['org']),nk(r['name'])): cov[r['ev']].setdefault(n_,set()).add(ekind(r['yr']))
LT={'police':'Police & public safety','secco':'Security company','lead':'Lead','partner':'Regional partner','secura':'Regional partner','drone':'Drone competitor','cuas':'Counter-drone','dji':'DJI and dealers','sectech':'Security tech','gov':'Government','enterprise':'Enterprise security','ps':'Police & public safety','ent':'Enterprise security'}
def covered(i,org,yr):  # a dated past-edition row (2020-2026) needs a past row of that org to be covered; anything else is covered by any row of that org
    k,k2=nk(org),nk2(org)
    past=bool(re.fullmatch(r'202[0-6]',str(yr)))
    ok_=lambda ks: ('past' in ks) if past else True
    if k in cov[i] and ok_(cov[i][k]): return True
    return any(len(k)>=6 and c and (k in c or c in k2) and ok_(ks) for c,ks in cov[i].items())
for e in E:
    for f in ('a','x','wn','exs'):
        for r in e.get(f) or []:
            y_=year(r[2],r[3]) if f=='a' else year(r[2]) if f=='x' else year(r[2],r[3],r[4] if len(r)>4 else '') if f=='wn' else year(r[2],r[3])
            if covered(e['id'],r[0],y_): continue
            if f=='a': add('Dashboard data (research)',e['id'],r[0],r[2],y_,r[3],'','',LT.get(r[1],r[1]))
            elif f=='x': add('Dashboard data (research)',e['id'],r[0],r[2],y_,'Exhibitor','','',LT.get(r[1],r[1]))
            elif f=='wn': add('Dashboard data (research)',e['id'],r[0],r[2],y_,'',r[3],'',LT.get(r[1],r[1]),(r[6] if len(r)>6 and str(r[6]).startswith('http') else ''),r[4] if len(r)>4 else '')
            else: add('Dashboard data (research)',e['id'],r[0],r[2],y_,r[3],'','',LT.get(r[1],r[1]),r[4] if len(r)>4 else '')
            cov[e['id']].setdefault(nk(r[0]),set()).add(ekind(y_))
    for r in e.get('ks') or []:
        st_=('Confirmed 2027' if str(r[2])=='2027' else 'Last edition') if r[3]=='c' else r[3]  # 'c' = confirmed speaker at the edition in r[2]
        add('Key people (champions)',e['id'],r[1],st_,year(st_,ed=r[2]) if r[3]=='c' else year(st_,r[2]),'Speaker',r[0],'','Police & public safety',r[4] if len(r)>4 else '')
# ---- 'Last edition' rows whose source gave no year: use the year that the event's other last-edition rows state.
# A deck's "past speaker" lists give no edition, so those stay "Not stated". Nothing is guessed.
LEY=defaultdict(Counter); OLY=defaultdict(set)
for r in R:
    if re.fullmatch(r'20\d\d',str(r['yr'])):
        if r['st']=='Last edition': LEY[r['ev']][r['yr']]+=1
        if r['st']=='Older edition': OLY[r['ev']].add(r['yr'])
EVF={x['id']:x for x in json.load(open(V+'event-facts.json'))['events']}  # Kanchi's event facts, e.g. SADEX last held in 2025
def last_ed(i):  # the event's last edition year: Kanchi's event fact if there is one, else only when every source that states it agrees
    if i in EVF and EVF[i].get('last_edition'): return EVF[i]['last_edition']
    c=LEY[i]
    if len(c)!=1: return None
    y=next(iter(c))
    return None if any(o>=y for o in OLY[i]) else y
STATS_FIX=Counter()
for r in R:
    if r['yr']==LASTED:
        deck='deck' in r['note'].lower() or 'deck' in r['src'].lower()
        r['yr']='Not stated' if deck or not last_ed(r['ev']) else last_ed(r['ev'])
        STATS_FIX['year from the event\'s last edition' if r['yr']!='Not stated' else 'year not stated']+=1
assert not any(r['yr']==LASTED for r in R)
for r in R:  # rows from the year Kanchi confirmed as the last edition are the last edition, not an older one
    f=EVF.get(r['ev'])
    if not f or not f.get('last_edition'): continue
    if r['st']=='Last edition' and r['yr']=='Not stated' and 'deck' not in (r['note']+r['src']).lower():
        r['yr']=f['last_edition']; r['note']=(r['note']+' · ' if r['note'] else '')+f['said']; STATS_FIX['year from an event fact']+=1
    elif r['st']=='Older edition' and r['yr']==f['last_edition']:
        r['st']='Last edition'; r['note']=(r['note']+' · ' if r['note'] else '')+f['said']; STATS_FIX['older -> last edition (event fact)']+=1
# a "Last edition" row whose stated year is before the event's last edition is an older edition
LE2={}
for i in {r['ev'] for r in R}:
    ys=[r['yr'] for r in R if r['ev']==i and r['st']=='Last edition' and re.fullmatch(r'20\d\d',str(r['yr']))]
    if ys: LE2[i]=Counter(ys).most_common(1)[0][0]
for r in R:
    if r['st']=='Last edition' and re.fullmatch(r'20\d\d',str(r['yr'])) and r['ev'] in LE2 and r['yr']<LE2[r['ev']] and Counter(x['yr'] for x in R if x['ev']==r['ev'] and x['st']=='Last edition')[LE2[r['ev']]]>=3:
        r['st']='Older edition'; STATS_FIX['last edition -> older edition']+=1
# ---- merge duplicates: same event, same org, same edition year
TYPE={'dronetech':'Drone industry tech','ps':'Police & public safety','secco':'Security company','ent':'Enterprise security','gov':'Government','lead':'Lead','integ':'Integrator','partner':'Regional partner','stpartner':'Security industry tech partner','dtpartner':'Drone industry tech partner','comp':'Drone competitor','drone':'Drone competitor','cuas':'Counter-drone','sectech':'Security tech',
      'Security companies':'Security company','Drone: other':'Drone industry tech'}  # stray source labels -> the standard type names
orgtype=defaultdict(Counter)
for i,v in C.items():
    for r in v['rows']:
        t='DJI and dealers' if r['org'].lower().startswith('dji') else TYPE.get(r['cat'],r['cat'])
        orgtype[nk(r['org'])][t]+=1
DK={}
for e in E:
    for d in e.get('dk') or []:
        DK[(e['id'],nk(d[0]))]=d; DK.setdefault(('*',nk(d[0])),d); DK.setdefault(('*',nk(d[1])),d)
# ---- one name per organisation: fold legal/branch suffixes into the shorter name (Axon Enterprise Inc -> Axon)
SUF=re.compile(r'^(enterprise|systems|inc|ltd|limited|bv|pty|group|fze|fzco|llc|technologies|technology|robotics|drones|softwareandservices|software|services|securitygroup|publicsafety|germany|se|middleeast|ag|gmbh|sa|srl|as|ab|corp|corporation|amt|dronepoweredsolutions|creativestudio|g4s|uk|usa|international)+$')
NOFOLD={'airbushelicopters'}
keys=sorted({nk(r['org']) for r in R if nk(r['org'])},key=len)
ALIAS={}
for k in keys:
    if k in NOFOLD: continue
    for s in keys:
        if len(s)>=3 and len(s)<len(k) and k.startswith(s) and SUF.match(k[len(s):]): ALIAS[k]=ALIAS.get(s,s); break
# Org facts (../org-facts.json): names that are the same organisation, and the organisation's type
for f in FACTS:
    for s_ in f.get('same_as',[])+f.get('replaces',[]): ALIAS[nk(s_)]=nk(f['org'])  # kept so checks can map the original labels
FTYPE={nk(f['org']):TYPE.get(f['type'],f['type']) for f in FACTS if f.get('type')}
def ok(x): k=nk(x) or nk2(x); return ALIAS.get(k,k)
for e in E:  # dock rows also found under the merged name (e.g. a Home Office unit -> UK Home Office)
    for d in e.get('dk') or []:
        DK.setdefault((e['id'],ok(d[0])),d); DK.setdefault(('*',ok(d[0])),d); DK.setdefault(('*',ok(d[1])),d)
# every dock account we know (sweep/dock-map.json), so its dock shows at ANY event in the master, not only events.json rows. DJI entries first.
for a in sorted(json.load(open(V+'sweep/dock-map.json')),key=lambda a:not a.get('dji')):
    for n in [a['account'],a.get('native') or '']+a.get('aliases',[]):
        if n and len(ok(n))>4: DK.setdefault(('*',ok(n)),[n,a['account'],a['source'],a['dock'],'',a.get('evidence',''),a.get('brand') or 'unknown',bool(a.get('dji'))])
SP={'Confirmed 2027':0,'Last edition':1,'Older edition':2,'Needs check':3,'Noted, not counted':4,'Inferred':5}
G={}
for r in R:
    k=(r['ev'],ok(r['org']),r['yr'])
    g=G.get(k)
    if not g: G[k]=dict(r,org=r['org'] if nk(r['org'])==k[1] else r['org'],srcs=[r['src']],names={r['name']} if r['name'] else set(),roles={r['role']} if r['role'] else set()); continue
    if nk(r['org'])==k[1] and nk(g['org'])!=k[1]: g['names'].add(g['org']); g['org']=r['org']
    elif nk(r['org'])!=k[1]: g['names'].add(r['org'])
    if r['src'] not in g['srcs']: g['srcs'].append(r['src'])
    if r['name']: g['names'].add(r['name'])
    if r['role']: g['roles'].add(r['role'])
    if SP.get(r['st'],9)<SP.get(g['st'],9): g['st']=r['st']
    for f in ('person','link','note','typ'):
        if not g[f] and r[f]: g[f]=r[f]
    g['x'].update({a:b for a,b in r['x'].items() if b})
RMI={x['id'] for x in json.load(open(V+'removed-events.json'))['events']}
DEL={nk(f['org']) for f in FACTS if f.get('delete')}
rows=[];deleted=Counter()
# One name per organisation everywhere: the org-facts name for merged orgs (same_as / replaces), else the name the sources use most
CANON={ok(f['org']):f['org'] for f in FACTS if not f.get('delete') and (f.get('same_as') or f.get('replaces'))}
nameC=defaultdict(Counter)
for r in R: nameC[ok(r['org'])][r['org']]+=1
def canon(k,fallback):
    if k in CANON: return CANON[k]
    c=nameC.get(k)
    if not c: return fallback
    ex=[n for n in c if nk(n)==k] or list(c)
    return sorted(ex,key=lambda n:(-c[n],len(n),n))[0]
for (i,k,yr),g in G.items():
    if i in RMI: continue
    if k in DEL: deleted[g['org']]+=1; continue
    ot=orgtype.get(k) or orgtype.get(nk(g['org']))
    typ=FTYPE.get(k) or (ot.most_common(1)[0][0] if ot else TYPE.get(g['typ'],g['typ']))
    d=DK.get((i,k)) or DK.get(('*',k))
    brand=((d[6] if d and len(d)>6 else '') or ('unknown' if d else '')).split('(')[0].strip()
    org=canon(k,g['org'])
    rows.append(dict(ev=i,event=EV[i]['n'],org=org,typ=typ,yr=yr,st=g['st'],role=' / '.join(sorted(g['roles'])),person=g['person'],
        name='; '.join(sorted(n for n in (g['names']|{g['org']}) if nk(n)!=k and n!=org)),brand=brand,dji=('Yes' if d[7] else 'No') if d and len(d)>7 else '',
        dock=(d[3] if d else (g['x'].get('dock') or '')),docksrc=(d[2] if d else ''),srcs=', '.join(g['srcs']),link=g['link'],note=g['note'],
        si=g['x'].get('si',''),country=g['x'].get('country',''),dockev=(d[5] if d and len(d)>5 else ''),dockacct=(d[1] if d else '')))
YO=lambda y:{'2027':0}.get(y,1 if y.isdigit() else 2)
rows.sort(key=lambda r:(EV[r['ev']].get('m') or 99,r['event'],YO(r['yr']),-int(r['yr']) if r['yr'].isdigit() else 0,r['org'].lower()))
TC={}
for r in rows:
    ot=orgtype.get(ok(r['org']))
    if ot and len(ot)>1 and set(ot)!={'DJI and dealers','Regional partner'} and ok(r['org']) not in FTYPE: TC[r['org']]=dict(ot)
# Possible duplicates that are still separate (checked on every build; pairs Kanchi or a check ruled out are in org-facts not_same)
import difflib
NS={frozenset((ok(a),ok(b))) for a,b,*_ in json.load(open(V+'org-facts.json')).get('not_same',[])}
ON=sorted({r['org'] for r in rows}); OK_={o:ok(o) for o in ON}; KS=defaultdict(set)
for o in ON: KS[OK_[o]].add(o)
STOPW={'of','and','the','for','de','du','des','la','le','et','und','der','van','in','on'}
def initials(x):
    w=[t for t in re.split(r'[\s\-/,]+',re.sub(r'\(.*?\)','',fold(x))) if t and t.lower() not in STOPW and re.match(r'[A-Za-z]',t)]
    return ''.join(t[0].lower() for t in w) if len(w)>=3 else ''
GENS=r'(police|policeservice|service|services|department|dept|force|forces|constabulary|office|agency|authority|uk|usa|us|inc|ltd|group|ministry|national|the|pd|policedepartment|fireservice|fireandrescueservice|fireandrescue|rescue|sheriffsoffice|county|city|government|nl|de|fr|it|es|corp|corporation|limited|gmbh|ag|sa|bv|ab|as|llc|plc|co|company|international|global|systems|technologies|technology|solutions|ai)+'
DUP={}
def flag(a,b,why):
    ka,kb=OK_[a],OK_[b]
    if ka==kb or frozenset((ka,kb)) in NS: return
    DUP.setdefault(frozenset((ka,kb)),[a,b,why])
for o in ON:
    for inner in re.findall(r'\((.*?)\)',o):
        for part in re.split(r'[,;/]',inner):
            kp=nk(part)
            for b in KS.get(ALIAS.get(kp,kp),()):
                if len(kp)>=3: flag(o,b,'one name holds the other in brackets')
    ini=initials(o)
    for b in KS.get(ALIAS.get(ini,ini),()) if len(ini)>=3 else (): flag(o,b,'one name is the initials of the other')
KL=sorted(KS)
for x_ in range(len(KL)):
    for y_ in range(x_+1,len(KL)):
        a_,b_=KL[x_],KL[y_]; s_,l_=sorted([a_,b_],key=len)
        if len(s_)>=5 and (l_.startswith(s_) or l_.endswith(s_)) and re.fullmatch(GENS,l_.replace(s_,'',1)): why='same name plus a generic word'
        elif min(len(a_),len(b_))>=8 and abs(len(a_)-len(b_))<=3 and difflib.SequenceMatcher(None,a_,b_).ratio()>=0.92: why='almost the same spelling'
        else: continue
        flag(sorted(KS[a_])[0],sorted(KS[b_])[0],why)
stats={'dupes':sorted(DUP.values(),key=lambda x:x[0].lower()),'deleted_orgs':dict(deleted),'typeconf':TC,'aliases':ALIAS,'raw_rows':len(R),'by_source':Counter(r['src'] for r in R),'rows':len(rows),'year_fixes':dict(STATS_FIX)}
json.dump({'rows':rows,'stats':stats},open(OUT,'w'),ensure_ascii=False)
print(stats)
