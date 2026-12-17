"""Collapse each event's layered rows (a, x, wn, ac, ks) into one row per organisation."""
import json,re,sys,os
ev=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'events.json'))
RANK={'c':4,'l':3,'o':2,'i':1,'n':0}
EVL={'c':'2027','l':'2026','o':'Older','i':'Inferred','n':'Noted'}
ALIAS={'securitas technology':'Securitas','securitas ab':'Securitas','dedrone':'Dedrone (Axon)'}
ROLEW=re.compile(r'speaker|keynote|sponsor|cso center|host|partner\b',re.I)
BUCKET={'dock':'dock','drone':'drone','plan':'drone','dsec':'drone','secco':'secco','ent':'ent','ps':'ps','gov':'ps','lead':'lead','partner':'partner'}
XB={'drone':'comp','cuas':'cuas','dji':'partner','sectech':'sectech'}
ABASE={'police':'ps','secco':'secco','lead':'lead','partner':'partner','secura':'partner'}
WBASE={'police':'ps','gov':'gov','enterprise':'ent','secco':'secco','partner':'partner'}
def setbase(r,b,force=False):
    if not b: return
    if force or r['base'] in (None,'lead'): r['base']=b
def split(n):
    m=re.match(r'^(.*?)\s*\((.*)\)\s*$',n)
    return (m.group(1).strip(),m.group(2).strip()) if m else (n.strip(),'')
def key(n):
    b,_=split(n);k=re.sub(r'[^a-z0-9 ]','',b.lower()).strip()
    return re.sub(r'[^a-z0-9 ]','',ALIAS.get(k,b).lower())
def yr(st,txt):
    m=re.search(r'(20\d\d)',txt or '')
    if st=='c': return '2027'
    if st=='i': return 'Inferred'
    return m.group(1) if m else ('2026' if st=='l' else 'Older')
RPRI=['Keynote','Speaker','Sponsor','Host','Organiser','Exhibitor','Partner','Delegation','Attending',"In organiser's deck",'Listed']
def role(h):
    h=(h or '').lower()
    for w,r in [("organiser's deck","In organiser's deck"),("organiser\u2019s deck","In organiser's deck"),('keynote','Keynote'),('speaker','Speaker'),('present','Speaker'),('sponsor','Sponsor'),('host','Host'),('organiser','Organiser'),('delegation','Delegation'),('exhibit','Exhibitor'),('partner','Partner'),('attend','Attending')]:
        if w in h: return r
    return 'Listed'
# Org facts (org-facts.json): an organisation's type wherever it appears, and names that are the same organisation
FACTS=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'org-facts.json')))['orgs']
for f in FACTS:
    for s_ in f.get('same_as',[])+f.get('replaces',[]): ALIAS[re.sub(r'[^a-z0-9 ]','',s_.lower()).strip()]=f['org']
FTYPE={key(f['org']):f['type'] for f in FACTS if f.get('type')}
FDEL={key(f['org']) for f in FACTS if f.get('delete')}
SRC={'police':'Your police list','secco':'Your security co. list','lead':'Your leads','partner':'Your partner list','secura':'Your partner list'}

# Inbound leads (Kanchi's CSV, Jun-Dec 2026): dock status straight from the lead. Contacts are not kept.
INB={x['Company']:x for x in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sweep','inbound-dock-status.json')))}
INMAP={'Chula Vista Police Department':(['Chula Vista PD'],None),'Helper Tecnologia':(['Helper Tecnologia'],None),'Atlas Aerospace':(['Atlas Aerospace SIA'],None),
 'SWIFT':(['SWIFT'],None),'Securitas':(['Securitas Belgium','Securitas (UK)','Securitas Chile'],None),'Quantum Systems':(['Quantum Systems'],None),
 'Poladrone':(['Poladrone Distribution (Aonic)'],None),'Petronas':(['Petronas'],None),'SOS Alarmtech':(['SOS Alarmtech'],None),
 'Qualcomm':(['Not given / Qualcomm India (Sandeep)'],'India'),'Regione Sardegna':(['Regione Sardegna'],None)}
ITYPE={'Public agency':'ps','Public agency (unverified)':'ps','Security company':'secco','End user':'ent','Integrator / drone provider':'integ'}
def inbound(org,sub):
    if org not in INMAP: return None
    names,needsub=INMAP[org]
    if needsub and sub!=needsub: return None
    L=[INB[n] for n in names if n in INB]
    if not L: return None
    st=L[0]['Dock status']
    if len(L)>1:
        how=', '.join(n.replace('Securitas ','').strip('()') for n in names)+': '+'; '.join(x['How we know'] for x in L)
        how='Securitas Belgium, UK and Chile came in as leads and none has a dock yet: Belgium was offered a trial once it has one, the UK asked which drone and dock to use, Chile flies piloted drones'
    else: how=L[0]['How we know']
    t=L[0]['Type']
    if org=='Regione Sardegna': t='gov'
    return {'st':st,'how':how,'stage':L[0]['Deal stage in FlytForce'],'cat':ITYPE.get(t,t if t=='gov' else None)}
RMI={x['id'] for x in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'removed-events.json')))['events']}  # events taken out at Kanchi's request
out={}
tot_before=tot_after=0
for e in ev:
    if e['id'] in RMI: continue
    rows={}
    def get(name):
        k=key(name);b,s=split(name)
        if k not in rows: rows[k]={'org':ALIAS.get(re.sub(r'[^a-z0-9 ]','',b.lower()).strip(),b),'sub':'','bucket':None,'roles':set(),'st':set(),'src':set(),'people':[],'detail':'','link':'','scored':0,'ent':[],'base':None,'sigk':'','sigt':''}
        r=rows[k]
        if s and not r['sub'] and not ROLEW.search(s): r['sub']=s
        elif s and ROLEW.search(s): r['roles'].add(role(s))
        return r
    n=0
    for a in e['a']:
        n+=1;r=get(a[0]);r['roles'].add(role(a[3]));r['ent'].append((a[2],role(a[3]),yr(a[2],a[3])));setbase(r,ABASE.get(a[1]));r['st'].add(a[2]);r['src'].add(SRC.get(a[1],'Your lists'));r['scored']|=a[4]
        if a[1]=='partner' or a[1]=='secura': r['bucket']=r['bucket'] or 'partner'
    for x in e['x']:
        n+=1;r=get(x[0]);r['st'].add(x[2]);r['ent'].append((x[2],'Exhibitor',yr(x[2],'')));setbase(r,XB[x[1]],True);r['src'].add('Your competitor list');r['bucket']=XB[x[1]];r['roles'].add('Exhibitor');r['scored']|=x[3]
    for w in e['wn']:
        n+=1;r=get(w[0]);r['st'].add(w[2]);note=w[4] or ''
        r['src'].add("Organiser's deck" if 'deck' in note else '2026 speaker list' if 'speaker list' in note else 'My research')
        wr='Speaker' if ('speaker' in note or w[3] or re.search(r'speaker|keynote',w[0],re.I)) else ('In the organiser\'s deck' if 'deck' in note else 'Listed')
        if len(w)>5 and w[5]: wr=w[5]  # deep sweep rows (16 Dec) carry their role explicitly
        r['roles'].add(wr if len(w)>5 and w[5] else ('Speaker' if wr=='Speaker' else 'Listed'));r['ent'].append((w[2],wr,yr(w[2],note)));setbase(r,WBASE.get(w[1]))
        if len(w)>6 and w[6] and not r['link']: r['link']=w[6]
        if w[3]: r['people'].append(w[3])
    for c in e.get('ac',[]):
        n+=1;r=get(c[1])
        if r['bucket'] not in ('comp','cuas','sectech'): r['bucket']=BUCKET.get(c[0],'ps') if not (r['bucket']=='partner' and c[0]=='partner') else 'partner'
        if c[0] in ('dock','drone','plan','dsec') and c[2]!='On your police-with-docks list': r['sigk']=c[0];r['sigt']=c[2]
        elif c[2]=='On your police-with-docks list': r['sigt']=c[2]
        else: setbase(r,{'secco':'secco','ent':'ent','gov':'gov','ps':'ps','partner':'partner','lead':'lead'}.get(c[0]))
        if c[2]: r['detail']=c[2]
        if c[3]: r['link']=c[3]
    ks=[]
    for k in e.get('ks',[]):
        n+=1;ks.append({'name':k[0],'role':k[1],'yr':k[2],'conf':k[3]=='c','url':k[4]})
    res=[]
    for r in rows.values():
        if key(r['org']) in FDEL: continue  # deleted at Kanchi's request (org-facts.json)
        if not r['bucket']: r['bucket']='ps'
        ib=inbound(r['org'],r['sub'])
        r['ib']=ib
        if ib:
            if r['base'] in (None,'lead') and ib['cat']: r['base']=ib['cat']
            r['sigt']='';r['sigk']='dock' if ib['st']=='Has a dock' else ''
        st=max(r['st'],key=lambda s:RANK[s]) if r['st'] else 'l'
        roles=[x for x in ['Keynote','Speaker','Sponsor','Host','Organiser','Exhibitor','Partner','Delegation','Attending','Listed'] if x in r['roles']]
        if len(roles)>1 and 'Listed' in roles: roles.remove('Listed')
        res.append({'org':r['org'],'sub':r['sub'],'bucket':r['bucket'],'role':' + '.join(roles[:2]),'ev':EVL[st],'evk':st,
                    'also':[EVL[s] for s in sorted(r['st'],key=lambda s:-RANK[s]) if s!=st],'src':sorted(r['src']),
                    'people':'; '.join(r['people']),'cat':FTYPE.get(key(r['org'])) or r['base'] or 'ps','ib':r['ib'],'ver':r['sigt'].startswith('Verified DJI dock'),'sigk':r['sigk'],'sigt':r['sigt'],'hit':any(x[0]=='c' for x in r['ent']),'hitRole':sorted({x[1] for x in r['ent'] if x[0]=='c'}),'past':sorted({(x[2],x[1]) for x in r['ent'] if x[0]!='c'},key=lambda p:(-(int(p[0]) if p[0].isdigit() else (0 if p[0]=='Older' else -1)),RPRI.index(p[1]) if p[1] in RPRI else 99)),'detail':r['detail'],'link':r['link'],'scored':r['scored']})
    tot_before+=n;tot_after+=len(res)
    out[e['id']]={'n':e['n'],'d':e['d'],'c':e['c'],'r':e['r'],'lines':n,'orgs':len(res),'rows':res,'ks':ks,'sz':e.get('sz'),'att':e.get('att'),'what':e['what'],'ds':e.get('ds'),'w':e.get('w'),'kp':e.get('kp'),'nt':e.get('nt'),'cpl':e.get('cpl'),'todo':e.get('todo')}
json.dump(out,open(sys.argv[2] if len(sys.argv)>2 else 'clean.json','w'),ensure_ascii=False,indent=0)
print('lines',tot_before,'orgs',tot_after)
