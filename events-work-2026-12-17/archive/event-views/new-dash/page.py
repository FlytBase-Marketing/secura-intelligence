import json,re,sys,datetime
sys.path.insert(0,'/home/user/lv')
C=json.load(open(sys.argv[1]));EV={e['id']:e for e in json.load(open(sys.argv[2]))}
ID=int(sys.argv[3]);e=EV[ID];R=C[str(ID)]['rows']
import json as _j
KNOWN=_j.load(open('/mnt/project-files/event-views/dashboard-rules.json'))['highlight_known_partners']  # one shared rules file for both dashboards
known=lambda o:any(k.lower() in o.lower() for k in KNOWN)
dji=lambda o:o.strip().lower().startswith('dji')
nk=lambda x:re.sub(r'[^a-z0-9 ]','',re.sub(r'\s*\(.*?\)','',x.lower())).strip()
def green(l):
    l=(l or '').lower()
    return 'no dock' not in l and not l.startswith('flytbase customer (won deals)')
def djidock(t):
    t=(t or '').lower().replace('not a verified dji dock','')
    if 'no dock' in t or 'own docking' in t: return False
    return ('dji' in t and 'dock' in t) or t.startswith('verified dock ssp') or t.startswith('live customer') or t.startswith('won') or 'flytbase trial' in t or 'existing customer' in t
def isdock(t):
    t=(t or '').lower()
    return 'dock' in t and 'no dock' not in t
DK={nk(d[0]):d for d in e.get('dk',[])}
CAT={'ps':'Police & public safety','secco':'Security company','ent':'Enterprise','gov':'Government','lead':'Lead','integ':'Integrator'}
YR=lambda r:'2027' if r['hit'] else (r['past'][0][0] if r['past'] else '')
def dockinfo(r):
    d=DK.get(nk(r['org']))
    clean=lambda x:re.sub(r'\s*\((research|own research)[^)]*\)','',x or '').strip()
    if d and len(d)>7 and d[7]: return 'g',clean(d[3]).replace('Verified dock SSP (Kanchi). ','Verified dock SSP · ').strip(' .')
    if d:
        b=(d[6] if len(d)>6 else 'unknown').split('(')[0].strip()
        return 's',clean(d[3])+(' · '+b+', not DJI' if b not in ('unknown','DJI') else ' · DJI not confirmed')
    if r['sigt']: return 's',clean(r['sigt'])
    return '',''
acc=[]
for r in R:
    if r['cat'] not in CAT: continue
    k,t=dockinfo(r)
    acc.append({'o':r['org']+(' ('+r['sub']+')' if r['sub'] and len(r['sub'])<25 and r['sub']!='16,000 attendees' else ''),'cat':CAT[r['cat']],'role':(' + '.join(r['hitRole']) if r['hit'] else (r['past'][0][1] if r['past'] else r['role'])),
                'yr':YR(r),'hit':r['hit'],'p':r['people'],'dk':k,'dt':t,'l':r['link'],'inf':r['evk']=='i' and not r['hit']})
acc.sort(key=lambda a:(a['dk']!='g',a['dk']!='s',a['inf'],a['o'].lower()))
def eco(f,key):
    L=[r for r in R if f(r)];L.sort(key=key)
    out=[]
    for r in L:
        d=DK.get(nk(r['org']))
        out.append({'o':r['org']+(' ('+r['sub']+')' if r['sub'] else ''),'yr':YR(r) or 'Inferred','hit':r['hit'],'kp':known(r['org']),'k':'dji' if dji(r['org']) else r['cat'],'cust':bool(d)})
    return out
tech=eco(lambda r:r['cat']=='sectech' or known(r['org']),lambda r:(not known(r['org']),not r['hit'],r['org'].lower()))
drone=eco(lambda r:(r['cat'] in('comp','dronetech','cuas') or dji(r['org'])) and not known(r['org']),lambda r:(not dji(r['org']),{'comp':0,'dronetech':1,'cuas':2}.get(r['cat'],1) if not dji(r['org']) else 0,not r['hit'],r['org'].lower()))
part=eco(lambda r:r['cat']=='partner' and not known(r['org']) and not dji(r['org']),lambda r:(not r['hit'],r['org'].lower()))
start=datetime.date(2027,10,9)
srcs=[['Exhibitor list 2027',e['src']]]+[['Size source '+str(i+1),u] for i,u in enumerate(e.get('rs') or [])]+[[a,b] for a,b in (e.get('v') or {}).get('src',[])]
D={'n':e['n']+' 2027','d':e['d']+' 2027','city':'Philadelphia','co':'United States','flag':'🇺🇸','days':(start-datetime.date(2026,12,16)).days,
 'what':e['what'],'att':'16,000+','exh':'600+','ses':'7','sesNote':e['ds'],'size':e['sz'],'nt':e['nt'],'cov':e['cpl'],'todo':e['todo'],
 'acc27':[a for a in acc if a['hit']],'accPast':[a for a in acc if not a['hit']],'tech':tech,'drone':drone,'part':part,'srcs':srcs,
 'nDock':sum(1 for a in acc if a['dk']=='g')}
json.dump(D,open(sys.argv[4],'w'),ensure_ascii=False)
print(len(D['acc27']),len(D['accPast']),len(tech),len(drone),len(part),D['nDock'])
for a in D['accPast'][:8]: print(a)
