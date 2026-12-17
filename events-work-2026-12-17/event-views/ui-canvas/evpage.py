import os as _os
EVD=_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'..','')  # the event-views folder (was /mnt/project-files/event-views/ on claude.ai)
import json,re,sys,datetime
tpl=open(EVD+'ui-canvas/v2.html').read()
rows=json.load(open(EVD+'master/sheet-exports/att.json'))['rows']
import glob
_have={(r['ev'],r['org'].lower(),r['yr']) for r in rows}
_byorg={}
for r in rows:
    if r.get('dji') or r.get('dock'): _byorg.setdefault(r['org'].lower(),r)
for f in glob.glob(EVD+'extra/ets-2027-*.json'):
    for x in json.load(open(f)):
        if (x['event'],x['org'].lower(),x['year']) in _have: continue
        d=_byorg.get(x['org'].lower(),{})
        rows.append({'ev':x['event'],'event':'','org':x['org'],'typ':x['type'],'yr':x['year'],'st':x['status'],'role':x['role'],'person':x['person'],
                     'name':x.get('name',''),'brand':d.get('brand',''),'dji':d.get('dji',''),'dock':d.get('dock',''),'link':'' if x['source'].startswith('/') else x['source'],'note':x['note']})
E=json.load(open(EVD+'events.json'));E=E['events'] if isinstance(E,dict) else E
RULES=json.load(open(EVD+'dashboard-rules.json'))
KNOWN=[k.lower() for k in RULES['highlight_known_partners']]
FLAG={'UK':'🇬🇧','Sweden':'🇸🇪','United States':'🇺🇸','USA':'🇺🇸'}
BUY={'Police & public safety':'Police & public safety','Security company':'Security company','Enterprise security':'Enterprise','Government':'Government'}
TECH={'Security tech','Security industry tech partner'}
DRONE={'DJI and dealers':'dji','Drone competitor':'comp','Drone industry tech':'dronetech','Drone industry tech partner':'dtpartner','Counter-drone':'cuas'}
def build(ev, out, title):
    e=[x for x in E if x['id']==ev][0]
    R=[r for r in rows if r['ev']==ev]
    is27=lambda r:r['yr']=='2027'
    def acc_rows(L):
        seen={};
        for r in sorted(L,key=lambda r:(r['st']!='Confirmed 2027',r['yr'] or '0'),reverse=False):
            k=r['org'].lower()
            if k in seen: continue
            dk='g' if r['dji']=='Yes' else ('s' if (r['dock'] or '').strip("' ") else '')
            seen[k]={'o':r['org'],'cat':BUY[r['typ']],'role':r['role'] or 'Listed','yr':r['yr'] or '',
              'hit':is27(r),'p':r['person'] or '','dk':dk,'dt':(r['dock'] or '').strip("'"),'l':r['link'] or '',
              'inf':r['st']=='Inferred','noted':r['st'].startswith('Noted')}
        out=list(seen.values())
        for a in out:
            if a['noted']: a['role']+=' (noted, not counted)'
        out.sort(key=lambda a:(a['dk']!='g',a['dk']!='s',a['inf'],a['o'].lower()))
        return out
    B=[r for r in R if r['typ'] in BUY]
    acc27=acc_rows([r for r in B if is27(r)])
    n27={a['o'].lower() for a in acc27}
    accPast=[a for a in acc_rows([r for r in B if not is27(r)]) if a['o'].lower() not in n27]
    def eco(L):
        seen={}
        for r in sorted(L,key=lambda r:not is27(r)):
            k=r['org'].lower()
            if k in seen: continue
            kp=r['typ'].endswith('tech partner') or any(x in k for x in KNOWN)
            seen[k]={'o':r['org'],'yr':r['yr'] or 'Inferred','hit':is27(r),'kp':kp,'k':DRONE.get(r['typ'],'sectech'),'cust':False}
        return list(seen.values())
    tech=eco([r for r in R if r['typ'] in TECH]); tech.sort(key=lambda x:(not x['kp'],x['o'].lower()))
    drone=eco([r for r in R if r['typ'] in DRONE]); drone.sort(key=lambda x:({'dji':0,'comp':1,'dronetech':2,'dtpartner':2,'cuas':3}[x['k']],x['o'].lower()))
    part=eco([r for r in R if r['typ']=='Regional partner'])
    m=re.match(r'(\d+)',e['d']); start=datetime.date(2027,e['m'],int(m.group(1)))
    att=f"{e['att']:,}" if e.get('att') else (re.search(r'[Oo]ver ([\d,]+)',e['what']).group(1)+'+' if re.search(r'[Oo]ver ([\d,]+)',e['what']) else '—')
    city=e['c'].split(',')[0]
    green=[a for a in acc27+accPast if a['dk']=='g']
    D={'n':e['n']+' 2027','d':e['d']+' 2027','city':city,'co':e['co'],'flag':FLAG.get(e['co'],''),'days':(start-datetime.date(2026,12,16)).days,
       'att':att,'nBuy':len(acc27)+len(accPast),'n27':sum(1 for a in acc27 if not a['noted']),'nDock':len(green),
       'size':e.get('sz') or e['what'],'sesNote':e['ds'],'cov':e['cpl'],'todo':e['todo'],
       'acc27':acc27,'accPast':accPast,'tech':tech,'drone':drone,'part':part,
       'srcs':[['Event site',e['src']]]+([['Floor plan 2027 (GES issue 51, 16 Dec 2026)','#']] if ev==120 else [])+[['Source '+str(i+1),u] for i,u in enumerate(e.get('rs') or []) if u!=e['src']]}
    # dummy key signals, written from the data
    S=[]
    if green: S.append(['for',f"{len(green)} verified DJI dock users seen here: "+', '.join(a['o'] for a in green[:5])+(f" and {len(green)-5} more." if len(green)>5 else '.')])
    if D['n27']: S.append(['for',f"{D['n27']} buyer accounts already confirmed for 2027, "+str(sum(1 for a in acc27 if a['dk']=='g' and not a['noted']))+" of them verified DJI dock users."])
    else: S.append(['against','No buyer account is confirmed for 2027 yet; the 2027 lists are not out.'])
    kp=[x['o'] for x in tech if x['kp']]
    if kp: S.append(['for','Partners here: '+', '.join(kp[:4])+'.'])
    comp=[x['o'] for x in drone if x['k']=='comp']
    if comp: S.append(['for',f"{len(comp)} drone competitor{'s' if len(comp)>1 else ''} present ("+', '.join(comp[:3])+'), so drone buyers come here.'])
    big=[x for x in tech if x['hit'] and x['o'] in ('Motorola Solutions','Axis Communications','Honeywell','Genetec','Milestone Systems','Hexagon','Axon')]
    djir=[r for r in R if r['typ']=='DJI and dealers' and is27(r)]
    if djir: S.append(['for','DJI exhibits in 2027'+(' ('+djir[0]['person']+')' if djir[0]['person'] else '')+'.'])
    if big: S.append(['for','Big security tech names confirmed for 2027: '+', '.join(x['o'] for x in big)+'.'])
    S.append(['open','Still to check: '+e['todo']])
    h=tpl
    h=re.sub(r'^const D = .*$', 'const D = '+json.dumps(D,ensure_ascii=False)+';', h, count=1, flags=re.M)
    h=re.sub(r'^const SIGS = \[.*?^\];', 'const SIGS = '+json.dumps(S,ensure_ascii=False)+';', h, count=1, flags=re.M|re.S)
    lab=lambda t:f"<span style=\"font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: #5B665E\">{t}</span>"
    h=h.replace(lab('Attendees (2025)'),lab('Attendees')).replace('{{e.att}}','{{e.att}}')
    h=h.replace(lab('Vendors (2025)'),lab('Buyer accounts')).replace('{{e.exh}}','{{e.nBuy}}')
    h=h.replace(lab('Drone sessions (2026)'),lab('Confirmed for 2027')).replace('{{e.ses}}','{{e.n27}}')
    h=h.replace('<title>Event page v2: IACP</title>','<title>'+title+'</title>')
    assert 'const SIGS = [[' in h and 'IACP Annual' not in h
    open(out,'w').write(h)
    print(ev, len(acc27), len(accPast), len(tech), len(drone), len(part), D['nDock'], D['days'])
build(120,EVD+'ui-canvas/out/EventETS.dc.html','Event page: Emergency Tech Show')
