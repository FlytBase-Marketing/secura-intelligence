"""Priority draft Sheet (.xlsx) from priority.py output. Usage: python3 export_priority.py priority-draft.json out.xlsx"""
import json,sys,re
from openpyxl import Workbook
from openpyxl.styles import PatternFill,Alignment,Font
from openpyxl.worksheet.table import Table,TableStyleInfo
V='/mnt/project-files/event-views/'
P=json.load(open(sys.argv[1])); R=json.load(open(V+'priority/priority-rules.json'))
AG=json.load(open(V+'priority/event-agenda.json'))['events']; GOV=json.load(open(V+'priority/gov-dock-fit.json'))['orgs']
REV={o['org']:o for o in json.load(open(V+'org-revenue.json'))['orgs']}
wb=Workbook(); wb.remove(wb.active); HF=PatternFill('solid',fgColor='EDEDED')
def sheet(name,head,rows,widths,wrap=()):
    ws=wb.create_sheet(name); ws.append(head)
    for r in rows: ws.append([('' if v is None else v) for v in r])
    for c in ws[1]: c.fill=HF; c.font=Font(bold=True)
    for i,w in enumerate(widths): ws.column_dimensions[ws.cell(row=1,column=i+1).column_letter].width=w
    for col in wrap:
        for c in ws[col][1:]: c.alignment=Alignment(wrap_text=True,vertical='top')
    ws.freeze_panes='C2'
    if rows:
        t=Table(displayName=re.sub(r'\W','',name),ref=f"A1:{ws.cell(row=1,column=len(head)).column_letter}{len(rows)+1}")
        t.tableStyleInfo=TableStyleInfo(name='TableStyleLight1',showRowStripes=False); ws.add_table(t)
j=lambda l:', '.join(l)
rows=[]
for x in P['events']:
    icp='; '.join(f"{k}: {j(v)}" for k,v in sorted(x['icp'].items()))
    rows.append([x['rank'],x['event'],x['verdict'],x['why'],x['score'],len(x['dji']),j(x['dji']),len(x['grey']),j(x['grey']),j(x['customers']),
        x['nicp'],icp,len(x['sec']),len(x['drn']),j(x['partners']),x['basis'],'Yes' if x['front_runner'] else '',x['research_verdict'],x['lp'],
        x['dates'],x['place'],x['region'],x['id']])
sheet('Priority draft',['Rank','Event','Verdict','Why','Score','DJI dock users','DJI dock users: who','Grey dock users','Grey dock users: who (count only if no DJI)',
 'FlytBase customers among the dock users','ICP accounts','ICP accounts: who','Security tech','Drone tech','Milestone / Genetec / Hikvision','Lists used',
 'Your front-runner','Research verdict (earlier pass)','Local partner (research)','Dates','Place','Region','Event id'],rows,
 [6,34,24,36,7,8,40,8,30,26,8,60,8,8,22,40,10,14,24,12,22,14,8],wrap=('D','G','I','L'))
how=[
 ['Goal',R['goal']],
 ['Score','DJI dock users + (ICP accounts ÷ 5). Grey dock users replace the DJI count only when an event has no DJI dock user. Five ICP accounts are worth one dock user.'],
 ['Dock users','From the master data: green (DJI) = any evidence of running a DJI dock. Grey = another brand or no brand named. FlytBase customers are counted as dock users and listed in their own column.'],
 ['ICP accounts','Orgs with no dock found that are: Enterprise security, Police & public safety, an inbound Lead, a Security company with revenue of USD 500m or more (see Big security companies), or a Government agency tagged as a plausible dock user (see Government dock fit; Maybe and No are not counted).'],
 ['Which year counts',R['which_rows_count']['rule']],
 ['Signals','Security tech and drone tech counts are shown but add no points. Among equal scores, events with more security tech + drone tech rank higher, then more security tech, then a tech partner present. Drone competitors add nothing.'],
 ['Tech partner (L2)','Milestone, Genetec or Hikvision exhibiting is shown in its own column and breaks ties. An event under a score of 1 with a few leads and one of them exhibiting gets "Via tech partner booth (L2)".'],
 ['Verdicts, checked in this order','1. Your own calls (No-go, Not for Secura (agenda), Refer to local partner). 2. Agenda tag drone-only or cross-industry: Not for Secura (agenda), see Agenda tags. 3. Research verdict Send local partner: Refer to local partner. 4. Score 1 or more: Secura candidate, ranked by score. 5. Under 1 with a few leads and a tech partner: Via tech partner booth (L2). 6. Under 1 with a few leads: Refer to local partner. 7. Nothing that counts: No leads found.'],
 ['Front-runners you named','NRF Protect, SJUK, ISC West, Critical Communications World, The Security Event, International Security Expo, GSX, FDIC, European Police Congress (column Your front-runner).'],
 ['Source','Master data (Secura events 2027: master data), 1,934 rows, built 16 Dec 2026. Rules: priority-rules.json. Script: event-views/priority/priority.py.'],
]
sheet('How it is scored',['Rule','What it means'],how,[28,140],wrap=('B',))
sheet('Agenda tags (draft)',['Event','Agenda tag','Why (from the research notes)','Event id'],[[a['event'],a['agenda'],a['basis'],a['id']] for a in sorted(AG,key=lambda a:(a['agenda'],a['event']))],[34,16,100,8],wrap=('C',))
FO={'yes':0,'maybe':1,'no':2}
sheet('Government dock fit',['Government org','Plausible dock user?','Why','Counted as ICP'],[[g['org'],g['dock_fit'].capitalize(),g.get('why',''),'Yes' if g['dock_fit']=='yes' else ''] for g in sorted(GOV,key=lambda g:(FO[g['dock_fit']],g['org']))],[50,12,90,10],wrap=('C',))
sys.path.insert(0,V+'priority')
big=P['big_security_companies']
PARENT={'Securitas UK':'Securitas AB'}
brow=[]
for o in sorted(REV):
    r=REV[o]
    brow.append([o,r['revenue'],r.get('year',''),r.get('status',''),'Yes' if o in big else '',('via '+PARENT[o]) if o in PARENT else ''])
sheet('Big security companies',['Security company','Annual revenue','Period','Basis','USD 500m or more','Note'],brow,[36,40,14,20,12,22])
wb.save(sys.argv[2]); print('ok',len(rows))
