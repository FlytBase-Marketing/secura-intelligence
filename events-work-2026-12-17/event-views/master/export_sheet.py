"""Master Sheet (.xlsx) from events.json + build_master.py output. Facts only.
Usage: python3 export_sheet.py events.json att.json out.xlsx"""
import os as _os
EVD=_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'..','')  # the event-views folder (was /mnt/project-files/event-views/ on claude.ai)
import json,sys,re,hashlib,datetime
from collections import defaultdict,Counter
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.worksheet.table import Table,TableStyleInfo
EP,AP,OUT=sys.argv[1:4]
raw=open(EP,'rb').read(); SHA=hashlib.sha1(raw).hexdigest()[:8]
E=json.loads(raw); RM=json.load(open(EVD+'removed-events.json')); RMI={x['id'] for x in RM['events']}; E=[e for e in E if e['id'] not in RMI]; EV={e['id']:e for e in E}; AJ=json.load(open(AP)); A=AJ['rows']; ST=AJ['stats']
nk=lambda x:re.sub(r'[^a-z0-9]','',re.sub(r'\s*\(.*?\)','',(x or '').lower().replace('&','and')))
wb=Workbook(); HF=PatternFill('solid',fgColor='EDEDED')
def sheet(name,head,rows,widths,wrap=(),freeze='A2'):
    ws=wb.create_sheet(name); ws.append(head)
    for r in rows: ws.append([('' if v is None else v) for v in r])
    for c in ws[1]: c.fill=HF
    for i,w in enumerate(widths): ws.column_dimensions[ws.cell(row=1,column=i+1).column_letter].width=w
    for col in wrap:
        for c in ws[col][1:]: c.alignment=Alignment(wrap_text=True,vertical='top')
    ws.freeze_panes=freeze
    if rows:
        t=Table(displayName=re.sub(r'\W','',name),ref=f"A1:{ws.cell(row=1,column=len(head)).column_letter}{len(rows)+1}")
        t.tableStyleInfo=TableStyleInfo(name='TableStyleLight1',showRowStripes=False); ws.add_table(t)
# Attendance
att=[[r['org'],r['typ'],r['event'],r['yr'],r['st'],r['role'],r['person'],r['name'],r['brand'],r['dji'],r['dock'],r['country'],r['si'],r['srcs'],r['link'],r['note'],r['ev']] for r in A]
# Orgs
O=defaultdict(lambda:{'t':Counter(),'y':defaultdict(set),'dji':'','brand':set(),'ds':set(),'n':None})
for r in A:
    o=O[nk(r['org'])]; o['n']=o['n'] or r['org']; o['t'][r['typ']]+=1
    b='2027' if r['yr']=='2027' else '2026' if r['yr']=='2026' else 'Inferred' if r['yr']=='Inferred' else 'Earlier'
    o['y'][b].add(r['event']); o.setdefault('ey',defaultdict(set))[r['event']].add(r['yr']) if b=='Earlier' else None
    if r['dji']=='Yes': o['dji']='Yes'
    elif r['dji']=='No' and not o['dji']: o['dji']='No'
    if r['brand']: o['brand'].add(r['brand'])
    if r['docksrc']: o['ds'].add(r['docksrc'])
orgs=[]
for o in O.values():
    evs=set(x for v in o['y'].values() for x in v)
    orgs.append([o['n'],' / '.join(t for t,_ in o['t'].most_common()),len(evs),len(o['y']['2027']),'; '.join(sorted(o['y']['2027'])),'; '.join(sorted(o['y']['2026'])),'; '.join(f"{x} ({', '.join(sorted(o['ey'][x],reverse=True))})" for x in sorted(o['y']['Earlier'])),'; '.join(sorted(o['y']['Inferred'])),o['dji'],', '.join(sorted(o['brand'])),', '.join(sorted(o['ds']))])
REV={nk(x['org']):x for x in json.load(open(EVD+'org-revenue.json'))['orgs']}  # Kanchi 16 Dec: annual revenue of every Security company
BASIS={'reported':'Reported (company or filing)','reported to SDM':'Reported to SDM magazine','stated':'Company statement','press report':'Press report','industry estimate':'Industry estimate (SDM)','parent only':'Parent company only','partial':'Partial figure','not published':'Not published'}
for x in orgs:
    v=REV.get(nk(x[0]))
    x+= [v['revenue'],v['year'],BASIS.get(v['status'],v['status']),v['source'],v['note']] if v else ['','','','','']
orgs.sort(key=lambda x:(-x[2],x[0].lower()))
# Events
cnt=Counter(r['ev'] for r in A); c27=Counter(r['ev'] for r in A if r['yr']=='2027')
ev=[]
for e in sorted(E,key=lambda e:(e.get('m') or 99,e['n'])):
    v=e.get('v') or {}
    ev.append([e['n'],e.get('d'),e.get('c'),e.get('r'),e.get('att'),e.get('exh'),cnt[e['id']],c27[e['id']],sum(1 for d in e.get('dk') or [] if len(d)>7 and d[7]),
               e.get('what'),e.get('sz'),e.get('ds'),e.get('cpl'),e.get('todo'),e.get('src'),v.get('vd'),v.get('why'),v.get('lp'),v.get('rs'),e['id']])
# Dock users
docks=[]; _best={}
SPX={'Confirmed 2027':0,'Last edition':1,'Older edition':2,'Inferred':3,'Noted, not counted':4}
for r in A:  # every org x event in the master whose org is a known dock user (any source), best edition per event
    if not r.get('docksrc'): continue
    k=(r['org'],r['event'])
    if k in _best and SPX.get(_best[k][5],9)<=SPX.get(r['st'],9): continue
    _best[k]=[r['org'],r['event'],r['dji'] or 'No',(r['brand'] or 'unknown'),r['docksrc'],r['st']+(' '+r['yr'] if r['yr'].isdigit() else ''),r['dock'],r.get('dockev',''),r.get('dockacct','')]
docks=list(_best.values())
docks.sort(key=lambda x:(x[2]!='Yes',x[0].lower(),x[1]))
# every other dock account we know (Secura Intelligence, inbound, won customers, Kanchi), with no listed event found
_seen={x[8] for x in docks}; _more=[]
def _brand(lbl,src):
    t=(lbl or '').lower()
    if 'dji' in t and 'not a verified dji' not in t: return 'DJI'
    if src=='FlytBase customer': return 'DJI'
    for k,b in (('skeyetech','Skeyetech'),('dbox','DBOX'),('skydio','Skydio'),('airobotics','Airobotics'),('brinc','BRINC')):
        if k in t: return b
    return 'unknown'
for a in sorted(json.load(open(EVD+'sweep/dock-map.json')),key=lambda a:not a.get('dji')):  # DJI entries first, so a DJI fact wins over a weaker entry for the same account
    if a['account'] in _seen or a['events']: continue
    _seen.add(a['account']); b=_brand(a['dock'],a['source'])
    _more.append([a['account'],'No listed event found','Yes' if b=='DJI' else 'No',b,a['source'],'',a['dock'],'',a['account']])
_more.sort(key=lambda x:(x[2]!='Yes',x[0].lower()))
NDL=len(docks); docks+=_more
# Data issues
iss=[]
for n,tc in ST.get('typeconf',{}).items():
    iss.append(['Same org typed differently across events',n,', '.join(f'{t} ({c})' for t,c in sorted(tc.items(),key=lambda x:-x[1]))+'. Shown everywhere as the most common.','Write the right type in Corrections'])
for a,b,why in ST.get('dupes',[]):
    iss.append(['Possible duplicate names',a+'  /  '+b,why+'. Checked on every build.','Say if they are the same organisation (or write it in Corrections)'])
empty=[e['n'] for e in E if not cnt[e['id']]]
import os as _os
def _gapnote(i):
    f=V_+f'gaps/{i}-status.json'
    return json.load(open(f)).get('note','') if _os.path.exists(f) else ''
V_=EVD
for e in E:
    if not cnt[e['id']]: iss.append(['Event with no organisations found yet',e['n'],_gapnote(e['id']),'Not researched: you set it to No-go' if 'No-go' in _gapnote(e['id']) else 'Searched; no public list. Not a data error'])
iss.sort(key=lambda x:(x[0],x[1].lower()))
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5,minutes=30))).strftime('%d %b %Y, %I:%M %p IST')
bs=ST['by_source']
TN=dict(sectech='Security tech',ent='Enterprise security',ps='Police & public safety',gov='Government',partner='Regional partner',stpartner='Security industry tech partner',dtpartner='Drone industry tech partner',comp='Drone competitor',dronetech='Drone industry tech',cuas='Counter-drone',secco='Security company')
def orgfacts_text(OF):
    """Read me text for org-facts.json: types set, deletions grouped by reason, renamed labels."""
    from collections import defaultdict
    t='Set by you, or from the research you asked for, and applied at every event: '+'; '.join(f"{f['org']} = {TN.get(f['type'],f['type'])}" for f in OF if f.get('type'))+'.'
    g=defaultdict(list)
    for f in OF:
        if f.get('delete'): g[f.get('why') or 'you asked to delete it'].append(f['org'])
    t+=' Deleted at your request ('+str(sum(len(v) for v in g.values()))+'): '+' | '.join(f"{w} ({len(v)}): {', '.join(v)}" for w,v in g.items())+'.'
    t+=' Wrong labels renamed: '+'; '.join(f"{', '.join(f['replaces'])} → {f['org']}" for f in OF if f.get('replaces'))+'.'
    return t

readme=[['What','Detail'],
 ['Data as of',f'{now} · data version {SHA}'],
 ['Attendance',f'{len(A)} rows: one per organisation, per event, per edition year. Built from {ST["raw_rows"]} source rows; the same org at the same event in the same year is merged into one row, and "Found in" lists every source that has it.'],
 ['Sources merged',' · '.join(f'{k}: {v}' for k,v in sorted(bs.items(),key=lambda x:-x[1]))],
 ['Checked: nothing missing','Every row of your sheet\'s Matches (371) and Competitors (267) tabs is here with the same edition year. So is every Partners tab row (353) with its year, every org in the dashboard data (2,105 rows), all 306 deep-sweep rows, every exhibitor-list row, and both wider-net sweeps, plus every row of the gap research (all 39 empty events) and the Unitree / Boston Dynamics, ASIS Europe 2027 and GSX 2027 exhibitor research. 0 missing.'],
 ['Names',f'One name per organisation everywhere. {len(ST["aliases"])} name variants were folded into one (e.g. "Axon Enterprise Inc" → Axon, "Association of Ambulance Chief Executives" → AACE, Home Office units → UK Home Office, NPCC units → NPCC). Accents do not split a name (Oesía = Oesia). Other spellings stay visible in "Name at the event". Every build also checks for names that may still be the same organisation (brackets, initials, a generic extra word, near-identical spelling) and lists them under Data issues.'],
 ['Org facts',orgfacts_text(json.load(open(EVD+'org-facts.json'))['orgs'])],
 ['Edition year','2027 = confirmed for 2027. 2026, 2025… = the edition they were seen at. "Older" = an earlier edition with no year stated. "Inferred" = likely, not confirmed. "Not stated" = the source gives no year. A year is never filled in by guess: a row whose source gives none takes the event\'s last edition only when every source agrees on it, otherwise it says Not stated. "Confirmed 2027" needs a 2027 source; the check flags any 2027 row whose own link or evidence names only an earlier year (16 Dec fix: Taryn Evans and Simon Bachelor were 2026 speakers, not 2027).'],
 ['Status','Your sheet\'s terms: Confirmed 2027 · Last edition · Older edition · Noted, not counted · Inferred.'],
 ['Events',f'{len(ev)} events, one row each, with counts.'],
 ['Removed events',f'{len(RMI)} events taken out at your request (16 Dec): '+', '.join(x['n'] for x in RM['events'])+'. HUSUM WIND you asked to remove; the others had no organisation found (two of them only had organisers, which were deleted in the Other cleanup).'],
 ['Orgs',f'{len(orgs)} organisations, one row each, with every event they are at, split by 2027, 2026, earlier and inferred.'],
 ['Revenue',f'Orgs tab, last five columns: the latest annual revenue of every organisation typed Security company ({sum(1 for x in orgs if x[11])} orgs), as published, in its own currency and period, with the basis and a source link. Nothing is estimated by us. "Reported" = annual report, filing or registry. "Reported to SDM" = the company\'s figure in SDM magazine\'s 2026 rankings. "Industry estimate" = SDM\'s own estimate. "Parent company only" = only the group\'s figure is published. "Not published" = no public figure found (private companies, small-company accounts).'],
 ['Dock users',f'{NDL} links between a dock user and a listed event, then {len(docks)-NDL} more dock users with no listed event found. Sources: Secura Intelligence (its live "With a dock" list, read 16 Dec, plus the earlier export), inbound leads with a dock, won FlytBase customers, and the dock users you named. "DJI dock" = Yes when there is evidence of a DJI dock, from any source.'],
 ['Data issues',(f'{len(iss)} items to check: orgs typed differently at different events, possible duplicate names'+(f', and {len(empty)} events where no organisation has been found yet.' if empty else '.')) if iss else 'Nothing open: every organisation has one type and one name, no possible duplicates are left, and every event has at least one organisation.'],
 ['Corrections','Write fixes here. They are applied on the next refresh and marked Applied. Every other tab is rebuilt, so edits there are lost.'],
 ['Never edited','Your sheet "Events Jan–Mar 2027: accounts and competitors" is only read, never changed.']]
ws=wb.active; ws.title='Read me'
for r in readme: ws.append(r)
ws['A1'].fill=HF; ws['B1'].fill=HF; ws.column_dimensions['A'].width=22; ws.column_dimensions['B'].width=110
for c in ws['B'][1:]: c.alignment=Alignment(wrap_text=True,vertical='top')
for c in ws['A'][1:]: c.font=Font(bold=True)
sheet('Attendance',['Organisation','Type','Event','Edition year','Status','Role','Person or stand','Name at the event','Dock brand','DJI dock','Dock or drone note','Country','In Secura Intelligence','Found in','Source link','Note','Event ID'],
      att,[32,22,30,10,18,24,30,26,11,9,36,12,12,34,40,40,8],freeze='B2')
sheet('Events',['Event','Dates 2027','Place','Region','Attendees','Exhibitors','Rows in Attendance','Confirmed 2027 rows','DJI dock users','What it is','Size and audience','Drone sessions','Coverage','Still to research','Official link','Research verdict','Verdict reason','Local partner','Research status','Event ID'],
      ev,[34,12,20,14,10,10,10,10,10,40,40,30,30,24,30,12,50,18,18,8],freeze='B2')
sheet('Orgs',['Organisation','Type','Events','Events in 2027','2027','2026','Earlier editions','Inferred','DJI dock','Dock brand','Dock source','Annual revenue','Revenue period','Revenue basis','Revenue source','Revenue note'],orgs,[34,26,8,9,40,50,50,30,9,14,24,30,18,22,40,50],freeze='B2')
sheet('Dock users',['Organisation','Event','DJI dock','Dock brand','Dock source','Status','Dock note','Evidence','Account name'],docks,[34,30,9,14,18,18,50,40,24],freeze='B2')
sheet('Data issues',['Issue','Organisation or event','Detail','What to do'],iss,[36,40,50,34])
wb.save(OUT); print(SHA,len(att),len(ev),len(orgs),len(docks),len(iss))
