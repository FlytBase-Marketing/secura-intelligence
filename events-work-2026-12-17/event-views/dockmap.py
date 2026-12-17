# Reverse dock-account mapping. Sources: Secura Intelligence dock accounts (verified DJI dock or dock stage),
# inbound leads with "Has a dock", and FlytBase won customers (Kanchi's list + FlytForce closed-won Secura deals).
# Writes e.dk = [[row name in event data, account, source, dock label, row year-status, evidence]] and sweep/dock-map.json.
import json,re,unicodedata
E=json.load(open('events.json'))
def fold(s): return unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
def nm(s): return re.sub(r'[^a-z0-9]','',fold(re.sub(r'\(.*?\)','',s)))
REG=[]
# Secura Intelligence live 'With a dock' list (read from the app on 16 Dec; 101 accounts, with dock model). Registered first so its dock model wins.
for r in json.load(open('sweep/si-docks-2026-12-16.json'))['rows']:
    REG.append({'acct':r['name'],'native':'','country':r['country'],'src':'Secura Intelligence',
                'label':f"{r['dock_model']} · {r['stage']} (Secura Intelligence, 16 Dec)",'ev':'https://secura-intelligence.vercel.app/accounts'})
# Dock users Kanchi named herself (16 Dec)
for n,c,lab,ev in (('Royal Thai Police','TH','Dock user (Kanchi, 16 Dec)',''),('Sharjah Police','AE','Dock user (Kanchi, 16 Dec)',''),
                   ('Network Rail','GB','Verified DJI dock user (Kanchi, 16 Dec): UK approval for BVLOS DJI Dock operations','https://www.dronewatch.eu/network-rail-obtains-uk-approval-for-bvlos-dji-dock-operations/'),
                   ('Spanish Ministry of Interior','ES','Verified DJI dock user (Kanchi, 16 Dec); its National Police used DJI Dock 3 at San Fermín 2026','https://shop.coptrz.com/blogs/news/dji-dock-3-police-san-fermin-spain'),
                   ('Greater Manchester Fire and Rescue Service','GB','Verified DJI dock user (Kanchi, 16 Dec)','https://www.facebook.com/manchesterfire/posts/we-are-delighted-to-host-the-uk-emergency-robotics-responders-organisation-ukerr/1288576383369645/')):
    REG.append({'acct':n,'native':'','country':c,'src':'Kanchi','label':lab,'ev':ev})
# UK police and national bodies Kanchi named as verified DJI dock users (16 Dec), from the COPTRZ DFR page.
# The page itself names only 7 as using dock technology (Norfolk, Met, Cleveland, Merseyside, GMP, West Midlands, Lancashire Fire); it says COPTRZ "works with" the rest.
# NPCC and Norfolk Constabulary are already FlytBase customers (green) below, so their customer label is kept.
COPTRZ='https://coptrz.com/drone-as-first-responder-for-public-safety/'
COPTRZ_DOCK={'Cleveland Police','Greater Manchester Police','Merseyside Police','Metropolitan Police Service','West Midlands Police'}
for n in ['Avon and Somerset Police','Bedfordshire Police','Cambridgeshire Constabulary','Cheshire Constabulary','City of London Police','Cleveland Police','Derbyshire Constabulary',
          'Dorset Police','Gloucestershire Constabulary','Greater Manchester Police','Hampshire & Isle of Wight Constabulary','Hertfordshire Constabulary','Humberside Police',
          'Lancashire Constabulary','Leicestershire Police','Merseyside Police','Metropolitan Police Service','North Yorkshire Police','South Wales Police','Staffordshire Police',
          'Suffolk Constabulary','Surrey Police','Sussex Police','Warwickshire Police','West Mercia Police','West Midlands Police','West Yorkshire Police','Police Scotland',
          'Police Service of Northern Ireland (PSNI)','British Transport Police','British Border Force','Isle of Man Constabulary']:
    REG.append({'acct':n,'native':'','country':'IM' if n.startswith('Isle of Man') else 'GB','src':'Kanchi',
                'label':'Verified DJI dock user (Kanchi, 16 Dec)'+('; the COPTRZ page lists it under "dock technology already in use"' if n in COPTRZ_DOCK else '; on the COPTRZ page as a force COPTRZ works with'),'ev':COPTRZ})
# Canadian police and fire Kanchi named as verified dock users (16 Dec), from the Remote Robotic (formerly RMUS Canada) reseller pages.
# The pages show the agencies as logos ("Trusted by Canadian police services" on /public-safety/policing, "Trusted by Canadian fire services" on /fire-rescue).
# They do not name each agency's dock brand (the reseller sells DJI Dock 3 and BRINC), so the brand stays unknown (grey) until Kanchi says DJI.
# Durham Regional Police Service is already in the Secura Intelligence list as DJI Dock 3 (pilot), so it is not added again here.
RR_P='https://remoterobotic.com/public-safety'; RR_F='https://remoterobotic.com/public-safety/fire-rescue'
for n,ev,note in (('Royal Canadian Mounted Police (RCMP)',RR_P,'logo on the Remote Robotic policing page'),('Ontario Provincial Police (OPP)',RR_P,'logo on the Remote Robotic policing page'),
                  ('Toronto Police Service',RR_P,'logo on the Remote Robotic policing page'),('York Regional Police',RR_P,'not seen on the Remote Robotic pages checked on 16 Dec; added on Kanchi\'s word'),
                  ('Toronto Fire Services',RR_F,'logo on the Remote Robotic fire-rescue page'),('Hamilton Fire Department',RR_F,'logo on the Remote Robotic fire-rescue page'),
                  ('St. Clair Township Fire Department',RR_F,'logo on the Remote Robotic fire-rescue page, as "St. Clair Fire Department"')):
    REG.append({'acct':n,'native':'','country':'CA','src':'Kanchi','label':'Verified dock user (Kanchi, 16 Dec); '+note+'; brand not named','ev':ev})
for r in json.load(open('sweep/account-segments.json')):
    if r['verified_dji_dock']=='yes' or r['signal'].startswith('Dock'):
        REG.append({'acct':r['name'],'native':r['native_name'],'country':r['country'],'src':'Secura Intelligence',
                    'label':'Verified DJI dock' if r['verified_dji_dock']=='yes' else r['signal'],'ev':r['portal_link']})
for r in json.load(open('sweep/inbound-dock-status.json')):
    if r['Dock status']=='Has a dock':
        REG.append({'acct':r['Company'],'native':'','country':r['Country'],'src':'Inbound lead','label':'Has a dock (inbound: '+r['How we know'][:80]+')','ev':''})
CUST=[('MOI Qatar','QA','Live customer; 2 won deals via Fusion Integrated Solutions'),('NPCC','GB','Live customer; won renewal'),
 ('Norfolk Constabulary','GB','Live customer; non-dock drone upsell won'),('Ministry of Interior Uruguay','UY','Won via Martin Fablet; DJI Dock 2'),
 ('Border Customs Netherlands','NL','Won 4 FlytBase Enterprise licences via DroneStars'),('Government of the Netherlands (special unit)','NL','Won on-prem deal via DroneStars'),
 ('DV&O Minjus (Dutch Ministry of Justice)','NL','Won renewal via DroneLand'),('French Military','FR','Won via Groupe Protec'),
 ('Irapuato / Torreón / CPN','MX','DJI Dock 3 renewals via Walross Tech'),('Vojenské lesy a majetky SR','SK','Won; DJI Dock 2 via UAVONIC'),
 ('Statnett','NO','Won: additional docks'),('LUGN Security','SE','FlytBase customer (won deals)'),('Titan Protection','US','FlytBase customer (won deals)'),
 ('Trigion','NL','FlytBase customer via DroneStars'),('GardaWorld','CA','FlytBase customer via ExoDrone'),('Airbus','GB','Enterprise security; verified dock user and FlytBase customer (Kanchi, 16 Dec)'),
 ('Prosegur','AR','FlytBase customer via Runco (NQN Petrol)'),('Securiton','DE','FlytBase customer (won deals)'),('Port of Amsterdam','NL','FlytBase customer via DroneStars'),
 ('BRW Glanerbrug','NL','Won: DJI Dock 2 via DroneLand'),('Italian Railway','IT','FlytBase customer via AI View Group'),('ASPI (Autostrade per l\'Italia)','IT','FlytBase customer via AI View Group'),
 ('Transport for NSW','AU','FlytBase customer'),('LA Metro','US','FlytBase customer via Advexure'),('CSX','US','FlytBase customer'),('Ambos Security','DE','FlytBase customer (won deal)'),('Groupe Protec','FR','FlytBase customer; won deals incl. French military deployment'),('MSS Security','AU','FlytBase customer; won renewal'),('Morgan Protection','US','FlytBase customer via DSLR Pros')]
SSP={'Securiton','Titan Protection','LUGN Security','Groupe Protec','Ambos Security','MSS Security','Trigion','Morgan Protection','GardaWorld','Prosegur'}
CUST=[(n,c,('Verified dock SSP (Kanchi). '+w) if n in SSP else w) for n,c,w in CUST]
for n,c,why in CUST: REG.append({'acct':n,'native':'','country':c,'src':'FlytBase customer','label':why,'ev':'FlytForce closed-won deals'})
# curated aliases: account -> event row names that are the same org
ALIAS={'Spanish Ministry of Interior':['Spanish Ministry of the Interior','Spanish Ministry of the Interior: SIRDEE / R&D and C-UAS Department','Ministerio del Interior (Spain)'],
 'Greater Manchester Fire and Rescue Service':['Greater Manchester Fire and Rescue','GMFRS'],
 'Gloucestershire Constabulary':['Gloucestershire Police'],'Metropolitan Police Service':['Metropolitan Police'],'British Border Force':['UK Border Force','Border Force'],
 'Police Service of Northern Ireland (PSNI)':['PSNI','Police Service of Northern Ireland'],'Isle of Man Constabulary':['Isle of Man','Isle of Man Police'],
 'Hampshire & Isle of Wight Constabulary':['Hampshire Constabulary','Hampshire and Isle of Wight Constabulary'],'Greater Manchester Police':['GMP'],'British Transport Police':['BTP'],'National Police':['Spanish National Police'],'Netherlands Police':['Netherlands Police (Politie)','Dutch National Police'],
 'Home Office':['UK Home Office, JSaRC','ESMCP (Home Office)','Home Office: Borders and Aviation Security Unit / Counter-Drones Unit','Home Office, Emergency Services Mobile Communications Programme','UK Home Office (Homeland Security Group)'],
 'Hampshire Constabulary':['Hampshire & Isle of Wight Constabulary','Thames Valley Police and Hampshire & Isle of Wight Constabulary'],
 'Oslo Police District':['Oslo Police District / Norwegian Police'],'Police zone Dendermonde (5443)':['Lokale Politie Dendermonde'],
 'Police zone Brussel HOOFDSTAD Elsene (5339)':['Politiezone Brussel-Hoofdstad/Elsene'],'Police University College':['Finnish Police University College'],
 'Fire and Rescue Corps':['Slovak Fire and Rescue Corps'],'Tatra Volunteer Mountain Rescue':['Tatra Mountain Rescue (TOPR)'],
 'Rijkswaterstaat (Directorate-General for Public Works and Water Management)':['Rijkswaterstaat'],'Essen Fire Department (Berufsfeuerwehr)':['Essen Fire Department'],
 'Chula Vista PD':['Chula Vista Police Department'],'Atlas Aerospace SIA':['Atlas Aerospace'],'MOI Qatar':['Qatar Ministry of Interior'],
 'NPCC':['NPCC drones team','Metropolitan Police / NPCC BVLOS programme','NPCC (UK Police Drone Lead)','National Police Chiefs’ Council (NPCC) drones programme','NPCC (technology)',"National Police Chiefs' Council: Less Lethal Weapons & Counter Drones"],
 'LUGN Security':['LUGN Security (Nimo)'],'Trigion':['Drone Flight Academy and Trigion'],'State Fire Service Headquarters':['Komenda Główna PSP (Polish State Fire Service HQ)','Polish State Fire Service HQ'],
 'Skeye':['Skeye'],
 'General Directorate of Security (Turkish National Police)':['Turkish National Police'],'Police General Headquarters':['Polish Police General HQ','Polish Police'],
 'Central Netherlands Emergency Control Room':['Central Netherlands Control Room'],
 'Royal Canadian Mounted Police (RCMP)':['RCMP (Royal Canadian Mounted Police)','RCMP','Royal Canadian Mounted Police','GRC'],'Ontario Provincial Police (OPP)':['Ontario Provincial Police','OPP'],
 'Toronto Police Service':['Toronto Police','TPS'],'York Regional Police':['York Regional Police Service','YRP'],'Toronto Fire Services':['Toronto Fire','TFS'],
 'Hamilton Fire Department':['Hamilton Fire'],'St. Clair Township Fire Department':['St. Clair Fire Department','St Clair Township Fire Department'],
 'Durham Regional Police Service':['Durham Regional Police','DRPS']}
# web finds: new rows (event id, row name, account, listType, status, role, source)
WEB=[(83,'Komenda Główna PSP (Polish State Fire Service HQ)','State Fire Service Headquarters','police','l','Hosted the KG PSP conference and had a stand at IFRE-EXPO 2025 (biennial; 2027 is next)','https://www.gov.pl/web/kgpsp/v-miedzynarodowe-targi-sprzetu-i-wyposazenia-strazy-pozarnej-i-sluzb-ratowniczych-kielce-ifre-expo'),
     (162,'Skeye','Skeye','partner','l','Innovation partner of DroneHorizon 2026 (Antwerp edition)','https://www.dronehorizon.org/')]
byname={}
for r in REG:
    for n in [r['acct'],r['native']]+ALIAS.get(r['acct'],[]):
        if n and len(nm(n))>4: byname.setdefault(nm(n),r)
for eid,row,acct,lt,st,role,src in WEB:
    e=[x for x in E if x['id']==eid][0]
    if not any(nm(w[0])==nm(row) for w in e['wn']): e['wn'].append([row,lt,st,role,'Dock reverse search 16 Dec',role,src])
BR=[('dji','DJI'),('skydio','Skydio'),('airobotics','Airobotics'),('percepto','Percepto'),('nokia','Nokia'),('hextronics','Hextronics'),('heisha','Heisha'),('flock','Flock'),('brinc','BRINC'),('asylon','Asylon'),('sunflower','Sunflower Labs'),('avy','Avy'),('azur','Azur Drones'),('easy aerial','Easy Aerial'),('skeyetech','Skeyetech (Azur Drones)'),('dbox','DBOX')]
def brand(txt,src):
    t=(txt or '').lower()
    for k,b in BR:
        if k in t and not ('not a verified dji' in t and k=='dji'): return b
    if src=='FlytBase customer': return 'DJI (FlytBase customer; Kanchi counts as verified dock)'
    return 'unknown'
# A dock user Kanchi named as DJI wins over a weaker, non-DJI entry from an earlier source (e.g. SI "Unknown" or "pilot" docks)
for r in REG:
    if r['src']=='Kanchi' and 'dji' in r['label'].lower():
        for n in [r['acct']]+ALIAS.get(r['acct'],[]):
            k=nm(n); cur=byname.get(k)
            if len(k)>4 and cur is not r and (cur is None or not brand(cur['label'],cur['src']).startswith('DJI')): byname[k]=r
# brand facts checked 16 Dec (fresh-dashboard thread): account-name prefix -> brand
BRAND_OVR={'orlandopolice':'Skydio (via Axon; dronexl.co/2026/02/25/orlando-skydio-drone-program)','stcharlescounty':'BRINC (dronexl.co/2026/05/05/st-charles-brinc-drone-program)',
 'chulavista':'DJI (dock used in a FlytBase trial)','denverpolice':'Skydio','dubaipolice':'DJI Dock 4 (Secura Intelligence, deployed, fact of 15 Dec); also an Airobotics drone-box network since 2021'}
def ovr(acct):
    k=nm(acct)
    for p,b in BRAND_OVR.items():
        if k.startswith(p): return b
    return None
out={};CATUP=0
for e in E:
    dk={}
    for k in ('a','wn','ac','x'):
        for r in e.get(k) or []:
            n=r[1] if k=='ac' else r[0]; st='' if k=='ac' else r[2]
            m=byname.get(nm(n))
            if not m and k=='ac' and r[0]=='dock':
                m={'acct':n,'src':'Research','label':r[2],'ev':r[3] if len(r)>3 else ''}
            if not m: continue
            key=nm(n)
            if key in dk:
                if st and (not dk[key][4] or 'cloin'.find(st)<'cloin'.find(dk[key][4])): dk[key][4]=st
                continue
            ev=m['ev']
            for w in WEB:
                if w[0]==e['id'] and nm(w[1])==key: ev=w[6]
            b=ovr(m['acct']) or brand(m['label'],m['src'])
            dk[key]=[n,m['acct'],m['src'],m['label'],st,ev,b,b.startswith('DJI')]
    if dk:
        e['dk']=list(dk.values())
        for d in e['dk']:
            L=out.setdefault(d[1],[])
            if not any(x[0]==e['id'] for x in L): L.append([e['id'],e['n'],d[0],d[4],d[2]])
        # make the existing account-signal row a dock signal for public bodies (not for partners/security companies)
        for a in e.get('ac',[]):
            if nm(a[1]) in dk and a[0] in('ps','gov','police','ent') and dk[nm(a[1])][2]!='FlytBase customer':
                a[0]='dock'; a[2]=dk[nm(a[1])][3]; CATUP+=1
    else: e.pop('dk',None)
json.dump(E,open('events.json','w'),ensure_ascii=False,separators=(',',':'))
res=[{'account':r['acct'],'native':r['native'],'country':r['country'],'source':r['src'],'dock':r['label'],'events':out.get(r['acct'],[]),
      'brand':(ovr(r['acct']) or brand(r['label'],r['src'])),'dji':(ovr(r['acct']) or brand(r['label'],r['src'])).startswith('DJI'),'evidence':r['ev'],
      'aliases':ALIAS.get(r['acct'],[])} for r in REG]  # brand, dji, evidence, aliases: new fields at the end
json.dump(res,open('sweep/dock-map.json','w'),ensure_ascii=False,indent=1)
print('accounts',len(REG),'with events',sum(1 for r in res if r['events']),'event links',sum(len(r['events']) for r in res),'ac upgraded',CATUP)
for r in res:
    if r['events']: print(r['source'][:9],'|',r['account'][:40],'|',', '.join(f"{x[1][:22]}({x[3]})" for x in r['events']))
