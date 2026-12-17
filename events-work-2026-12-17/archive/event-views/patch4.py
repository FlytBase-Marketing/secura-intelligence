import json
p='/home/user/secura-events/events.json'
E=json.load(open(p))
by={e['id']:e for e in E}
KS={
 120:[['Taryn Evans','NPCC Drones Programme lead (Met Police)','2026','c','https://www.emergencytechshow.com/2026-speakers'],
      ['Simon Bachelor','Head of Drones Programme, British Transport Police','2026','c','https://www.emergencytechshow.com/2026-speakers']],
 109:[['Taryn Evans','UK police drone lead (NPCC)','2026','c','https://dronexpo.co.uk/dronex-2026-key-facts']],
 27:[['Taryn Evans','NPCC drones strategic lead','2026','i','https://policeprofessional.com/?p=142384']],
}
for i,k in KS.items(): by[i]['ks']=k
json.dump(E,open(p,'w'),ensure_ascii=False,separators=(',',':'))
h='/home/user/secura-events/index.html';s=open(h).read()
R=[
("const W0={scale:5,","const W0={champ:4,scale:5,"),
("const WL={scale:","const WL={champ:['Key UK drone leads speaking','Taryn Evans (NPCC) and Simon Bachelor (British Transport Police), per person'],scale:"),
("e.cdm=e.pp?","e.ch=(e.ks||[]).reduce((s,k)=>s+(k[3]=='c'?1:.4),0);e.cdm=e.pp?"),
("  const p={\n   scale:","  const p={\n   champ:W.champ*e.ch,\n   scale:"),
("const COMP=[['scale'","const COMP=[['champ','#e11d48','Key UK drone leads'],['scale'"),
("<span class=\"t\">${esc(e.n)}<small>","<span class=\"t\">${esc(e.n)}${e.ch?' <span class=\"pill\" style=\"background:#e11d48;color:#fff\">'+(e.ks.map(k=>k[0].split(' ')[0]).join(' + '))+'</span>':''}<small>"),
("${e.wn.length?`<h3>Wider net","${e.ks?`<h3>Key UK drone leads speaking</h3><ul>${e.ks.map(k=>`<li><b>${esc(k[0])}</b>, ${esc(k[1])}: ${k[3]=='c'?'on the '+esc(k[2])+' speaker list':'likely, not confirmed ('+esc(k[2])+')'} <a href=\"${esc(k[4])}\" target=\"_blank\" rel=\"noopener\">source</a></li>`).join('')}</ul>`:''}${e.wn.length?`<h3>Wider net"),
]
for a,b in R:
    assert s.count(a)==1,a
    s=s.replace(a,b)
open(h,'w').write(s)
print('ok')
