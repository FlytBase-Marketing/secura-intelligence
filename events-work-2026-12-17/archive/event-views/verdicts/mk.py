# usage: python3 mk.py  -> prints JSON edits for rows in results.json not yet pushed
import json,sys,os
base=os.path.dirname(os.path.abspath(__file__))
L=json.load(open(base+'/list.json'))
R=json.load(open(base+'/results.json'))
pushed=set(json.load(open(base+'/pushed.json'))) if os.path.exists(base+'/pushed.json') else set()
idx={r['n']:i for i,r in enumerate(L)}
edits=[];names=[]
for n,v in R.items():
    if n in pushed and '--all' not in sys.argv: continue
    i=idx[n]; row=i+2; l=L[i]
    def md(s): return {"markdown":s} if s and '](' in s else (s or None)
    cells=["Researched now",v['v'],v['why'],v.get('who') or l['what'] or None, v.get('acc') or l['acc'] or None, v.get('top') or l['ds'] or None, md(v.get('people')), v.get('miss') or None, md(v.get('src'))]
    edits.append({"kind":"writeCells","sheet":"Events","topLeft":f"D{row}","rows":[cells]})
    names.append(n)
print(json.dumps(edits,ensure_ascii=False))
json.dump(names,open('/tmp/names.json','w'))
