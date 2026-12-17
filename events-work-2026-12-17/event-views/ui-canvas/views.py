import os as _os
EVD=_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'..','')  # the event-views folder (was /mnt/project-files/event-views/ on claude.ai)
import json,re,collections
V=EVD
rows=json.load(open(V+'master/sheet-exports/att.json'))['rows']
E={e['id']:e for e in (lambda x:x['events'] if isinstance(x,dict) else x)(json.load(open(V+'events.json')))}
rem=json.load(open(V+'removed-events.json'))
remids={x['id'] for x in rem['events']}
VD={v['id']:v for v in json.load(open(V+'priority/v2/verdicts.json'))}
BUY={'Police & public safety':'ps','Security company':'secco','Enterprise security':'ent','Government':'gov'}
SEC={'Security tech','Security industry tech partner'}
DRO={'DJI and dealers','Drone competitor','Drone industry tech','Drone industry tech partner','Counter-drone'}
def dockk(r):
    if r['dji']=='Yes': return 'g'
    d=(r['dock'] or '').strip("' ").lower()
    if d and 'dock' in d and 'no dock' not in d and 'not verified' not in d: return 's'
    return ''
ST={'Confirmed 2027':'c','Last edition':'l','Older edition':'o','Inferred':'i'}
evs={};acc={}
for r in rows:
    ev=r['ev']
    if ev in remids or ev not in E or ev not in VD: continue
    st=ST.get(r['st'])
    if not st: continue
    x=evs.setdefault(ev,{'buy':set(),'g':set(),'s':set(),'sec':set(),'dro':set(),'c27':set(),'tp':set()})
    o=r['org']
    if r['typ'] in BUY:
        x['buy'].add(o); k=dockk(r)
        if k=='g': x['g'].add(o)
        elif k=='s': x['s'].add(o)
        if st=='c': x['c27'].add(o)
        a=acc.setdefault(o,{'o':o,'t':BUY[r['typ']],'dk':'','ev':{}})
        if k=='g' or (k=='s' and a['dk']!='g'): a['dk']=k
        prev=a['ev'].get(ev)
        if not prev or 'clio'.index(st)<'clio'.index(prev[0]): a['ev'][ev]=[st,r['yr'] or '']
    elif r['typ'] in SEC: x['sec'].add(o)
    elif r['typ'] in DRO: x['dro'].add(o)
    if re.match(r'(milestone|genetec|hikvision)',o.lower()): x['tp'].add(o.split()[0])
VC={'Go':'go','Attend with tech partner':'tp','Refer to local partner':'lp','Skip':'sk','No-go':'ng'}
EV=[]
for i,v in VD.items():
    if i in remids or i not in E: continue
    e=E[i]; x=evs.get(i,{'buy':set(),'g':set(),'s':set(),'sec':set(),'dro':set(),'c27':set(),'tp':set()})
    m=re.match(r'(\d+)',e['d'] or '')
    EV.append({'id':i,'n':e['n'],'d':e['d'],'m':e['m'],'day':int(m.group(1)) if m else 1,'city':e['c'].split(',')[0],'co':e['co'],'r':e['r'],
      'vd':VC[v['verdict']],'why':v['reason'],'lp':v.get('local_partner') or '','att':e.get('att'),
      'nb':len(x['buy']),'ng':len(x['g']),'ns':len(x['s']),'nsec':len(x['sec']),'ndro':len(x['dro']),'n27':len(x['c27']),
      'gn':sorted(x['g']),'tp':sorted(x['tp'])})
EV.sort(key=lambda e:(e['m'],e['day']))
ids={e['id'] for e in EV}
A=[]
for a in acc.values():
    evl=[[k,v[0],v[1]] for k,v in a['ev'].items() if k in ids]
    if not evl: continue
    if a['dk'] or len(evl)>=2:
        A.append({'o':a['o'],'t':a['t'],'dk':a['dk'],'ev':evl})
A.sort(key=lambda a:({'g':0,'s':1,'':2}[a['dk']],-len(a['ev']),a['o'].lower()))
out={'ev':EV,'acc':A}
json.dump(out,open(EVD+'ui-canvas/out/views-data.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(EV),len(A),collections.Counter(a['dk'] for a in A),collections.Counter(e['vd'] for e in EV), len(json.dumps(out)), sorted(remids))
