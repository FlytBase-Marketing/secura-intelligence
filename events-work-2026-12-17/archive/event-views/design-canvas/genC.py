import json,math,collections
d=json.load(open('/tmp/dz/clean.json'))
ids=[('105',1),('122',2),('30',3),('120',4),('140',5),('174',6),('42',7),('89',8),('91',9),('2',10)]
cols=[('Police and public safety',['ps'],'b'),('Security majors',['secco'],'b'),('Enterprise CSOs',['ent'],'b'),('Government',['gov','lead'],'k'),('Partners and integrators',['partner','sectech','integ'],'p'),('Competitors',['comp','cuas'],'o'),('Confirmed dock users',None,'g'),('Other dock or drone signal',None,'g')]
S={'g':['#E6F3EC','#C6E6D3','#9ED3B4','#6FBC92'],'b':['#E7EEFB','#C9D8F6','#A5BDF0','#7E9FE8'],'k':['#F0F0EE','#E0E0DC','#CBCBC5','#B3B3AC'],'p':['#EFE9FA','#DDD0F4','#C7B3EC','#AE93E2'],'o':['#FCEDE6','#F8D6C6','#F3BBA2','#EC9C7A'],'n':['#F1F1EC','#E2E2DC','#CFCFC8','#B8B8B0']}
data=[]
for k,rk in ids:
    e=d[k];c=collections.Counter(r['cat'] for r in e['rows'])
    vals=[sum(c[b] for b in bs) for _,bs,_ in cols[:6]]+[sum(1 for r in e['rows'] if r['ver'] or (r.get('ib') or {}).get('st')=='Has a dock'),sum(1 for r in e['rows'] if not (r['ver'] or (r.get('ib') or {}).get('st')=='Has a dock') and r['sigk'] in ('dock','drone','plan'))]
    c27=sum(1 for r in e['rows'] if r['hit'])
    data.append((rk,e,vals,c27,len(e['ks']),len(e['rows'])-c27))
mx=[max(r[2][i] for r in data) for i in range(len(cols))]
m27=max(r[3] for r in data);msg=max(r[5] for r in data)
def cell(v,m,fam):
    if not v: return '<td style="text-align: center; color: #8A8F96">–</td>'
    st=min(3,max(0,math.ceil(v/m*4)-1))
    return f'<td style="text-align: center; font-weight: 600; font-variant-numeric: tabular-nums; background: {S[fam][st]}">{v}</td>'
w=[19]+[7.3]*8+[7,7,7]
heads=['Event']+[c[0] for c in cols]+['2027 hitlist','Past signals','Champions']
th=''.join(f'<th scope="col" style="width: {w[i]}%{"" if i==0 else "; text-align: center"}">{h}</th>' for i,h in enumerate(heads))
trs=[]
for rk,e,vals,c27,ks,sg in data:
    nm=e['n'].replace('The Emergency Tech Show','Emergency Tech Show').replace('IACP Annual Conference','IACP')
    tds=f'<th scope="row" style="text-align: left; font-weight: 400"><span style="display: flex; gap: 10px; align-items: baseline"><span style="color: #5E636B; font-size: 12px; font-variant-numeric: tabular-nums; width: 18px">{rk}</span><span style="display: flex; flex-direction: column"><b style="font-weight: 600">{nm}</b><span style="color: #5E636B; font-size: 12px">{e["d"]} · {e["c"]} · {e["orgs"]} orgs</span></span></span></th>'
    tds+=''.join(cell(v,mx[i],cols[i][2]) for i,v in enumerate(vals))
    tds+=(f'<td style="text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; background: #17191C; color: #FFFFFF">{c27}</td>' if c27 else '<td style="text-align: center; color: #8A8F96">–</td>')
    tds+=cell(sg,msg,'n')
    tds+=('<td style="text-align: center"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: #0E6B4A; color: #FFFFFF; font-size: 12px; font-weight: 600">'+str(ks)+'</span></td>') if ks else '<td style="text-align: center; color: #8A8F96">–</td>'
    trs.append('<tr>'+tds+'</tr>')
html=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Top 10 events compared</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<style>
body{{margin:0}}
.t{{width:100%;border-collapse:separate;border-spacing:0;overflow:clip;font-size:13.5px;border:1px solid #E3E3DE;border-radius:10px}}
.t th[scope=col]{{font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:#5E636B;font-weight:600;padding:12px 10px;border-bottom:1px solid #D9D9D2;background:#FAFAF8;vertical-align:bottom;line-height:1.3}}
.t td,.t th[scope=row]{{padding:10px;border-bottom:1px solid #ECECE7;border-left:1px solid #F1F1EC}}
.t th[scope=row]{{border-left:none}}
.t tbody tr:last-child td,.t tbody tr:last-child th{{border-bottom:none}}
</style>
</helmet>
<div style="width: 1280px; box-sizing: border-box; background: #FFFFFF; font-family: Inter, system-ui, sans-serif; color: #17191C; padding: 40px; display: flex; flex-direction: column; gap: 20px; line-height: 1.4">
  <div style="display: flex; flex-direction: column; gap: 6px">
    <h1 style="margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.01em">Top 10 events, compared by who is there</h1>
    <p style="margin: 0; color: #4A4F57; font-size: 14px; max-width: 860px">Each cell counts organisations after the merge, so a company listed in 2026 and 2027 counts once. The 2027 hitlist counts organisations confirmed for 2027; past signals counts the rest, who came to an earlier edition. Darker means more, compared within the column. Ranks are from the current formula, which is unchanged.</p>
  </div>
  <table class="t">
    <thead><tr>{th}</tr></thead>
    <tbody>
{chr(10).join(trs)}
    </tbody>
  </table>
  <p style="margin: 0; color: #5E636B; font-size: 12.5px">Organisations are counted once, in the category they belong to. Confirmed dock users are verified DJI dock users from your Secura Intelligence data plus inbound leads that told us they have a dock; other dock or drone signals include my own research. Partners include security tech such as Motorola and Genetec. Competitors include counter-drone firms. Champions are Taryn Evans, Simon Bachelor and Christiaan De Ridder speaking. IACP is the October Annual Conference.</p>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1280,"height":1160}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
open('/tmp/dz/root/project/Compare.dc.html','w').write(html)
B=open('/tmp/dz/b.js').read()
DJ=open('/tmp/dz/data.js').read()
for t,o in [('A','Main'),('B','Page')]:
    s=open(f'/tmp/dz/{t}.tpl').read().replace('__DATA__',DJ).replace('__B__',B)
    open(f'/tmp/dz/root/project/{o}.dc.html','w').write(s)
    print(o,len(s))
for rk,e,vals,c27,ks,sg in data: print(rk,e['n'],vals,c27,ks)
