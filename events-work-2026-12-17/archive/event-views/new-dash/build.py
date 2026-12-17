import json,sys,datetime,re
C=json.load(open(sys.argv[1])); EV={e['id']:e for e in json.load(open(sys.argv[2]))}
IDS=[122,105,30,140,120,32,174,8,2,99]
import json as _j
KNOWN=_j.load(open('/mnt/project-files/event-views/dashboard-rules.json'))['highlight_known_partners']  # one shared rules file for both dashboards
ACC={'ps','secco','ent','gov','lead','integ'}
FLAG={'US':'🇺🇸','UK':'🇬🇧','France':'🇫🇷','Italy':'🇮🇹','Sweden':'🇸🇪','Norway':'🇳🇴','UAE':'🇦🇪'}
CN={'US':'United States','UK':'United Kingdom','UAE':'United Arab Emirates'}
MON='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
today=datetime.date(2026,12,16)
def dji(o): return o.strip().lower().startswith('dji')
import os
def nolist(i):
    p=f'/mnt/project-files/event-views/exhibitors/{i}-status.json'
    return bool(os.path.exists(p) and json.load(open(p)).get('no_list'))
def known(o): return any(k.lower() in o.lower() for k in KNOWN)
DK=set()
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
def nk(x): return re.sub(r'[^a-z0-9 ]','',re.sub(r'\s*\(.*?\)','',x.lower())).strip()
def dock(r): return nk(r['org']) in DK  # dk[7] = DJI dock evidence, set by the research thread
def nm(r): return r['org']+(' ('+r['sub']+')' if r['sub'] and len(r['sub'])<22 else '')
def top(lst,key=None):
    if key: lst=sorted(lst,key=key)
    return lst[:5],max(0,len(lst)-5)
out=[]
for i in IDS:
    e=EV[i];c=C[str(i)] if str(i) in C else C[i];R=c['rows']
    DK.clear();DK.update(nk(d[0]) for d in e.get('dk',[]) if len(d)>7 and d[7])
    m=re.match(r'(\d+)\D*?(?:(\d+)\s*)?([A-Z][a-z]{2})',e['d']);day=int(m.group(1));mo=MON.index(m.group(3))+1
    start=datetime.date(2027,mo,day)
    city,co=[x.strip() for x in e['c'].rsplit(',',1)]
    tech=[r for r in R if r['cat']=='sectech' or known(r['org'])]
    tl,tn=top(tech,key=lambda r:(not known(r['org']),not r['hit'],r['org'].lower()))
    dr=[r for r in R if (r['cat'] in('comp','dronetech','cuas') or dji(r['org'])) and not known(r['org'])]
    dl,dn=top(dr,key=lambda r:(not dji(r['org']),{'comp':0,'dronetech':1,'cuas':2}.get(r['cat'],1) if not dji(r['org']) else 0,not r['hit'],r['org'].lower()))
    pa=[r for r in R if r['cat']=='partner' and not known(r['org']) and not dji(r['org'])]
    pl,pn=top(pa,key=lambda r:(not r['hit'],r['org'].lower()))
    a27=[r for r in R if r['cat'] in ACC and r['hit']]
    al,an=top(a27,key=lambda r:(not dock(r),r['org'].lower()))
    ap=[r for r in R if r['cat'] in ACC and not r['hit']]
    pl2,pn2=top(ap,key=lambda r:(not dock(r),r['org'].lower()))
    ch=lambda L,k: [{'t':nm(r),'k':k(r)} for r in L]
    out.append({'id':i,'n':e['n'],'d':e['d'],'mo':mo,'days':(start-today).days,'city':city,'co':CN.get(co,co),'flag':FLAG.get(co,''),
      'tech':ch(tl,lambda r:'kp' if known(r['org']) else ''),'techN':tn,
      'drone':ch(dl,lambda r:'comp' if dji(r['org']) else r['cat']),'droneN':dn,
      'part':ch(pl,lambda r:''),'partN':pn,
      'a27':ch(al,lambda r:'dock' if dock(r) else ''),'a27N':an,
      'past':ch(pl2,lambda r:'dock' if dock(r) else ''),'pastN':pn2,
      'nAcc':len(a27),'noEx':not e['x'] and not any(re.search('Exhibitor|Sponsor',r['role']) for r in R),'nolist':nolist(i)})
out.sort(key=lambda x:x['days'])
json.dump(out,open(sys.argv[3],'w'),ensure_ascii=False)
for x in out: print(x['n'],x['d'],x['days'],len(x['tech']),x['techN'],len(x['drone']),x['droneN'],len(x['part']),x['partN'],len(x['a27']),x['a27N'],len(x['past']),x['pastN'],[t['t'] for t in x['tech']])
