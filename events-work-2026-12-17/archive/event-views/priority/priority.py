# Draft 2027 priority order from the master data and Kanchi's rules (priority-rules.json).
# Usage: python3 priority.py <att.json> <out.json>
import json,re,sys,collections
V='/mnt/project-files/event-views/'
R=json.load(open(V+'priority/priority-rules.json'))
A=json.load(open(sys.argv[1])); A=A['rows'] if isinstance(A,dict) else A
E=json.load(open(V+'events.json')); E=E['events'] if isinstance(E,dict) else E
EV={int(e['id']):e for e in E}
RMI={int(x['id']) for x in json.load(open(V+'removed-events.json'))['events']}
FR=set(json.load(open(V+'priority/kanchi-event-calls.json'))['front_runners_she_named'])
CALLS={c['id']:c for c in json.load(open(V+'priority/kanchi-event-calls.json'))['calls']}
AGENDA={a['id']:a for a in json.load(open(V+'priority/event-agenda.json'))['events']}
CUSTACC={a['account'] for a in json.load(open(V+'sweep/dock-map.json')) if a['source']=='FlytBase customer'}
GOV={g['org']:g['dock_fit'] for g in json.load(open(V+'priority/gov-dock-fit.json'))['orgs']}
FX=R['icp']['fx_usd_per_unit_approx']; MINREV=R['icp']['security_company_min_revenue_usd_m']
UNIT={'million':1,'billion':1000,'trillion':1e6}
def usd_m(s):
    m=re.search(r'(USD|GBP|EUR|SEK|NOK|CAD|JPY|AED) ([\d.,]+) (million|billion|trillion)',s or '')
    return float(m.group(2).replace(',',''))*UNIT[m.group(3)]*FX[m.group(1)] if m else None
PARENT={'Securitas UK':'Securitas AB'}
REV={o['org']:o for o in json.load(open(V+'org-revenue.json'))['orgs']}
def revenue_usd(org):
    o=REV.get(PARENT.get(org,org)); return usd_m(o['revenue']) if o else None
BIG={o for o in REV if (revenue_usd(o) or 0)>=MINREV}
SEC=set(R['signals']['security_tech_types']); DRN=set(R['signals']['drone_tech_types']); DSIDE=DRN|{'Drone competitor'}
ALWAYS=set(R['icp']['types_always_icp']); PARTN=R['partners_for_l2']
EXW=R['which_rows_count']['exhibitor_role_words']; SPW=R['which_rows_count']['speaker_role_words']
LISTW=R['which_rows_count']['exhibitor_list_words']
def kind(r):
    t=((r.get('role') or '')+' '+(r.get('person') or '')).lower()
    if any(w in t for w in SPW): return 'spk'
    if any(w in t for w in EXW): return 'exh'
    return 'oth'
def list_row(r,k):
    # Does this 2027 row come from a real exhibitor or speaker list? Judged on the role alone (not the person's job title).
    # Sponsors, partners and organisers (incl. a conference chair listed as organiser) don't make a list 'out'.
    t=(r.get('role') or '').lower()
    return any(w in t for w in (SPW if k=='spk' else LISTW))
by=collections.defaultdict(list)
for r in A:
    if r['ev'] in RMI: continue
    by[r['ev']].append(r)
out=[]
for ev,rows in by.items():
    e=EV[ev]
    has27={k:any(r['st']=='Confirmed 2027' and kind(r)==k and list_row(r,k) for r in rows) for k in ('exh','spk')}
    def counts(r):
        k=kind(r)
        if k in ('exh','spk'): return r['st']=='Confirmed 2027' or (not has27[k] and r['st']=='Last edition')
        return r['st'] in ('Confirmed 2027','Last edition')
    C=[r for r in rows if counts(r)]
    orgs={}
    for r in C:
        o=orgs.setdefault(r['org'],{'typ':r['typ'],'dji':False,'grey':False,'st':set()})
        o['st'].add(r['st'])
        if r.get('dockacct') in CUSTACC: o['cust']=True
        if r.get('dji')=='Yes': o['dji']=True
        elif r.get('docksrc'): o['grey']=True
    dji=sorted(o for o,v in orgs.items() if v['dji']); grey=sorted(o for o,v in orgs.items() if v['grey'] and not v['dji'])
    icp=collections.defaultdict(list)
    for o,v in orgs.items():
        if v['dji'] or v['grey']: continue
        t=v['typ']
        if t in ALWAYS: icp[t].append(o)
        elif t=='Security company' and o in BIG: icp['Security company (USD 500m+)'].append(o)
        elif t=='Government' and GOV.get(o)=='yes': icp['Government (dock fit)'].append(o)
    nicp=sum(len(v) for v in icp.values())
    docks=len(dji) if dji else len(grey)
    score=round(docks+nicp/R['icp_per_dock_user'],2)
    sec=sorted(o for o,v in orgs.items() if v['typ'] in SEC); drn=sorted(o for o,v in orgs.items() if v['typ'] in DRN)
    dside=sum(1 for v in orgs.values() if v['typ'] in DSIDE)
    part=sorted({p for p in PARTN for o in orgs if o.lower().startswith(p.lower().split()[0])})
    rv=(e.get('v') or {}).get('vd') or ''
    kc=CALLS.get(ev)
    if kc: vd,why=kc['call'],'Kanchi: '+kc['said']
    elif ev in AGENDA: vd,why='Not for Secura (agenda)','Agenda is '+AGENDA[ev]['agenda']+(' (Kanchi: may suit FlytBase)' if score>=1 else '')
    elif rv=='Send local partner': vd,why='Refer to local partner','Research verdict: small or local event'
    elif score>=1: vd,why='Secura candidate',''
    elif part and (nicp or grey): vd,why='Via tech partner booth (L2)','A few leads, and '+', '.join(part)+' exhibit'
    elif nicp or grey: vd,why='Refer to local partner','A few leads but under the bar'
    else: vd,why='No leads found',(', '.join(part)+' exhibit' if part else '')
    basis='Exhibitors: '+('2027' if has27['exh'] else 'last edition')+' · Speakers: '+('2027' if has27['spk'] else 'last edition')
    out.append({'id':ev,'event':e['n'],'dates':e.get('d'),'place':e.get('c'),'region':e.get('r'),'verdict':vd,'score':score,
        'dji':dji,'customers':[o for o in (dji or grey) if orgs[o].get('cust')],'grey':grey,'icp':{k:sorted(v) for k,v in icp.items()},'nicp':nicp,'sec':sec,'drn':drn,'partners':part,
        'orgs_counted':len(orgs),'drone_side':dside,'rows_total':len(rows),'basis':basis,'research_verdict':rv,'why':why,'agenda':(AGENDA.get(ev) or {}).get('agenda',''),'front_runner':ev in FR,'lp':(e.get('v') or {}).get('lp') or ''})
VO={'Secura candidate':0,'Via tech partner booth (L2)':1,'Refer to local partner':2,'Not for Secura (agenda)':3,'No leads found':4,'No-go':5}
out.sort(key=lambda x:(VO[x['verdict']],-x['score'],-(len(x['sec'])+len(x['drn'])),-len(x['sec']),-len(x['partners']),x['event']))
for i,x in enumerate(out,1): x['rank']=i
json.dump({'big_security_companies':sorted(BIG),'events':out},open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
print(collections.Counter(x['verdict'] for x in out)); print('big security cos',len(BIG))
