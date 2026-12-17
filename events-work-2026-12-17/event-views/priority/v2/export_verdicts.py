# verdicts.json -> verdicts.xlsx (tabs "Event verdicts" and "How we decided") for the priority Sheet
import os as _os
EVD=_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'..','..','')  # the event-views folder (was /mnt/project-files/event-views/ on claude.ai)
import json,sys
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
D=EVD+'priority/v2/'
out=json.load(open(D+'verdicts.json')); how=json.load(open(D+'how-we-decided.json'))
wb=Workbook(); ws=wb.active; ws.title='Event verdicts'
ws.append(['Verdict','Event','Dates 2027','Place','Why','Dock users','ICP accounts','Signals','Tech partner','Local partner','Evidence used','Data gaps','Confidence','Kanchi call','Event id'])
for x in out:
    ws.append([x['verdict'],x['event'],x['dates_2027'],x['place'],x['reason'],'; '.join(x['dock_users']),'; '.join(x['icp']),x['signals'],', '.join(x['tech_partners']),x['local_partner'],x['evidence_basis'],x['data_gaps'],x['confidence'],'Yes' if x['kanchi_call'] else '',x['id']])
fills={'Go':'DDF5B0','Attend with tech partner':'E8F0FB','Refer to local partner':'FFF4D6','Skip':'EEEEEE','No-go':'F9DEDC'}
for i,w in enumerate([22,34,16,20,70,48,48,48,22,28,16,48,11,11,9]): ws.column_dimensions[chr(65+i)].width=w
for c in ws[1]: c.font=Font(bold=True)
for row in ws.iter_rows(min_row=2):
    row[0].fill=PatternFill('solid',fgColor=fills[row[0].value]); row[0].font=Font(bold=True)
    for c in row: c.alignment=Alignment(wrap_text=True,vertical='top')
ws.freeze_panes='C2'
ws2=wb.create_sheet('How we decided')
for t in how: ws2.append([t])
ws2.column_dimensions['A'].width=140
for r in ws2.iter_rows():
    for c in r: c.alignment=Alignment(wrap_text=True,vertical='top')
ws2['A1'].font=Font(bold=True,size=13)
wb.save(sys.argv[1] if len(sys.argv)>1 else EVD+'priority/v2/out/verdicts.xlsx')
