# Merge exhibitors/<id>.json (rows {org,kind,status,role,src}) into events.json.
# kind partner -> e.a [org,'partner',status,role,counted]; else e.x [org,kind,status,counted].
# Sources kept in e.exs [org,kind,status,role,src]. Idempotent.
import json,glob,os,re
E=json.load(open('events.json'));ids={e['id']:e for e in E}
def nm(s):
    s=re.sub(r'\(.*?\)','',s.lower())
    s=re.sub(r'\b(inc|llc|ltd|gmbh|bv|systems|system|solutions|technologies|technology|corp|co|international|america|enterprise)\b','',s)
    return re.sub(r'[^a-z0-9]','',s)
RANK={'c':3,'l':2,'o':1,'i':0,'n':0,'x':0}
added=0
for f in sorted(glob.glob('exhibitors/*.json')):
    b=os.path.basename(f)[:-5]
    if not b.isdigit(): continue
    e=ids.get(int(b))
    if not e: print('no event',b); continue
    e.setdefault('x',[]); e.setdefault('exs',[])
    for r in json.load(open(f)):
        org,k,st=r['org'],r['kind'],r['status']
        if any(nm(x[0])==nm(org) and x[2]==st for x in e['exs']): continue
        same_a=[a for a in e['a'] if nm(a[0])==nm(org) and (a[1]=='partner' or k=='partner')]
        same_x=[x for x in e['x'] if nm(x[0])==nm(org)]
        if any(a[2]==st for a in same_a) or any(x[2]==st for x in same_x):
            e['exs'].append([org,k,st,r.get('role',''),r.get('src','')]); continue
        best=max([RANK.get(a[2],0) for a in same_a if a[4]]+[RANK.get(x[2],0) for x in same_x if x[3]]+[-1])
        cnt=1 if st in('c','l') and RANK[st]>best else 0
        if cnt:  # newer status wins the count
            for a in same_a:
                if a[1]=='partner': a[4]=0
            for x in same_x: x[3]=0
        if k=='partner': e['a'].append([org,'partner',st,r.get('role','Exhibitor'),cnt])
        else: e['x'].append([org,k,st,cnt])
        e['exs'].append([org,k,st,r.get('role',''),r.get('src','')]); added+=1
    if any('soundthinking' in nm(a[0]) for a in e['a']):
        cx=[(a[0],a[2]) for a in e['a'] if 'soundthinking' in nm(a[0])]
        cx.sort(key=lambda c:-RANK.get(c[1],0)); e['cx']=[list(cx[0])]
json.dump(E,open('events.json','w'),ensure_ascii=False,separators=(',',':'))
print('added',added)
