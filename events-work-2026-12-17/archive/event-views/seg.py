import json,re,unicodedata,collections
R=json.load(open('/tmp/w/seg.json'));E=json.load(open('events.json'))
def n(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    s=re.sub(r'\(.*?\)','',s); s=re.sub(r'[^a-z0-9 ]',' ',s); s=re.sub(r'\b(the|of|and|department|dept)\b',' ',s)
    return ' '.join(s.split())
idx={}
for r in R:
    for k in (r['name'],r['native_name']):
        if k: idx.setdefault((n(k),r['country']),r); idx.setdefault((n(k),''),r)
A={'UK Home Office, JSaRC':('Home Office','GB'),'ESMCP (Home Office)':('Home Office','GB'),'UK Home Office (Homeland Security Group)':('Home Office','GB'),
'Oslo Police District / Norwegian Police':('Oslo Police District','NO'),'Polish Border Guard':('Border Guard Headquarters','PL'),
'Slovak Fire and Rescue Corps':('Fire and Rescue Corps','SK'),'Finnish Police University College':('Police University College','FI'),
'Polizia di Stato (Italy)':('State Police','IT'),'BKA (German Federal Criminal Police)':('Federal Criminal Police Office','DE'),
'Swedish Armed Forces (Home Guard)':('Swedish Home Guard','SE'),'Humberside Fire & Rescue':('Humberside Fire and Rescue Service','GB'),
'Northamptonshire Fire and Rescue':('Northamptonshire Fire and Rescue Service','GB'),'Greater Manchester Fire and Rescue':('Greater Manchester Fire and Rescue Service','GB'),
'Merseyside Fire and Rescue':('Merseyside Fire & Rescue Service','GB'),'Tatra Mountain Rescue (TOPR)':('Tatra Volunteer Mountain Rescue','PL'),
'City of Rome':('Metropolitan City of Rome','IT'),'French Ministry of the Interior':('Ministry of the Interior','FR'),'Italian Ministry of the Interior':('Ministry of the Interior','IT'),
'Polish State Fire Service HQ':('State Fire Service Headquarters','PL'),'Polish Police General HQ':('Police General Headquarters','PL'),'Spanish National Police':('National Police','ES'),
'Arma dei Carabinieri':('Carabinieri','IT'),'Guardia di Finanza':('Financial Guard','IT')}
OVR={
"Metropolitan Police":("Docks on police rooftops: Islington pilot, West End and Hyde Park next (own research)","https://news.met.police.uk/news/met-launches-new-drone-programme-to-keep-londoners-safe-502464"),
"British Transport Police":("7 drone-in-a-box sites live: Leeds, 4 in south London, Leicester, Manchester, Aug 2026 (own research)","https://www.btp.police.uk/news/btp/news/england/btp-expands-drone-capability-with-launch-of-seventh-remote-site/"),
"Thames Valley Police and Hampshire & Isle of Wight Constabulary":("Rooftop dock in Southampton launched from the control room, Jun 2025 (own research)","https://policeprofessional.com/?p=142384"),
"Cleveland Police":("DFR across 5 sites covering all of Cleveland, Aug 2026 (own research)","https://www.policeoracle.com/article-library/drone-as-first-responder-pilot-expanded-across-cleveland/"),
"West Midlands Police":("2 DFR drones in Coventry flown remotely from Birmingham, Jan 2026 (own research)","https://www.heliguy.com/blogs/posts/drone-as-first-responder-uk-police-update/"),
"North Yorkshire Police":("NPCC DFR trial site (own research)","https://www.heliguy.com/blogs/posts/drone-as-first-responder-uk-police-update/"),
"National Police Chiefs’ Council (NPCC) drones programme":("Runs the UK drone-in-a-box DFR trials (own research)","https://www.suasnews.com/2025/10/a-brief-history-of-the-uks-drone-in-a-box-npcc-drone-as-a-first-responder-trials/"),
"Dubai Police":("Drone Box network since 2021 (Airobotics), JLT and Uptown Dubai (own research)","https://www.khaleejtimes.com/uae/dubai-police-drones-emergency-scenes-patrols-999-control-room"),
"Denver Police Department":("2 Skydio docks on HQ roof, DFR pilot (own research)","https://www.denver7.com/news/crime/denver-police-quietly-launch-drones-as-first-responders-in-program-to-fight-crime-from-the-sky"),
"Atlanta Police Department":("Skydio DFR Center of Excellence with 3 docks at the APD training centre (own research)","https://dronexl.co/2025/05/01/skydio-drone-first-responder-atlanta"),
"Swedish Police Authority":("Rooftop remote drones in Malmö since 2024, Helsingborg added, more regions in 2026 (own research)","https://polisen.se/aktuellt/nyheter/syd/2026/februari/fjarrstyrda-dronare-gor-polisen-mer-effektiv/"),
"Swedish Police (Västra Götaland, Gothenburg)":("Swedish Police run rooftop remote drones (Malmö, Helsingborg) (own research)","https://polisen.se/aktuellt/nyheter/syd/2026/februari/fjarrstyrda-dronare-gor-polisen-mer-effektiv/"),
"Securitas AB":("Sells a drone-in-a-box service (own research)","https://www.securitas.ie/products-and-services/electronic-security/drone-solutions/"),
"Securitas Sverige":("Securitas sells a drone-in-a-box service (own research)","https://www.securitas.ie/products-and-services/electronic-security/drone-solutions/"),
"Securitas Technology (Securitas AB)":("Securitas sells a drone-in-a-box service (own research)","https://www.securitas.ie/products-and-services/electronic-security/drone-solutions/"),
"Politie Westkust (Christiaan De Ridder, deputy chief)":("FlytBase customer. Drone-in-a-box launching from the dunes, Jul 2026 (own research)","https://www.vrt.be/vrtnws/nl/2026/07/22/politie-westkust-test-drone-die-autonoom-opstijgt-vanuit-de-duin/"),
"Lokale Politie Dendermonde":("Drone-in-a-box on the police station roof, Aug 2026 (own research)","https://www.politie.be/5443/nieuws/proefproject-drone-box"),
"Politie CARMA (Genk)":("Drone-in-a-box at Port of Limburg, flown from Genk, since 2024 (own research)","https://www.politie.be/5909/nieuws/politie-carma-komt-met-innovatief-drone-concept-in-port-of-limburg"),
"Politiezone Brussel-Hoofdstad/Elsene":("Remote BVLOS drones from the dispatch centre with Citymesh, 2025 (own research)","https://www.brusselstimes.com/1552107/police-drones-are-being-tested-in-brussels-capital-ixelles-police-zone"),

}
def find(nm):
    if nm in A: k,c=A[nm]; return idx.get((n(k),c))
    return idx.get((n(nm),''))
def grp(sig):
    if 'dock' in sig.lower() and 'not a verified' not in sig.lower(): return 'dock'
    if sig.startswith('Dock'): return 'dock'
    if sig in('Drones in use','Drones being bought or trialled'): return 'drone'
    if sig.startswith('Drone security company'): return 'dsec'
    if sig=='Plans only (intent)': return 'plan'
    return 'other'
TOT=collections.Counter()
for e in E:
    seen={};out=[]
    items=[(a[0],a[1],'a') for a in e['a'] if a[4] and a[1]!='secura']+[(w[0],w[1],'wn') for w in e['wn'] if w[2] in('c','l','i')]
    for nm,t,src in items:
        if nm in seen: continue
        r=find(nm)
        if nm in OVR: g,det,link='dock',OVR[nm][0],OVR[nm][1]
        elif r: g=grp(r['signal']); det=r['signal']+(', '+r['dock_stage'].lower()+' dock' if r['dock_stage'] and 'dock' not in r['signal'].lower() else ''); link=r['portal_link']
        elif t=='secco': g,det,link='secco','',''
        elif t=='partner': g,det,link='partner','',''
        elif t=='police' and src=='a': g,det,link='dock','On your police-with-docks list',''
        elif t=='lead': g,det,link='lead','',''
        elif t=='enterprise': g,det,link='ent','',''
        elif t=='gov': g,det,link='gov','',''
        else: g,det,link='ps','',''
        seen[nm]=1; out.append([g,nm,det,link]); TOT[g]+=1
    e['ac']=out
json.dump(E,open('events.json','w'),ensure_ascii=False)
print(TOT)
B={e['id']:e for e in E}
for i in (42,120,122,176,105):
    print(B[i]['n'],collections.Counter(x[0] for x in B[i]['ac']))
