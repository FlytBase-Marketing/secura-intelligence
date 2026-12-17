import json
p='/home/user/secura-events/events.json'
E=json.load(open(p))
PP={'IACP Annual Conference':[.95,0],'Nordic Security Summit':[.7,.1],'GSX':[.1,.5],'ISC West':[.05,.35],'Milipol Paris':[.4,.1],'SADEX':[.3,.1],'Dronitaly':[.2,.2]}
for e in E:
    if e['n'] in PP: e['pp']=PP[e['n']]
json.dump(E,open(p,'w'),ensure_ascii=False,separators=(',',':'))
h='/home/user/secura-events/index.html';s=open(h).read()
R=[
("e.sc=e.att?Math.max(Math.log10(e.att/100),0):1;",
 "e.sc=e.att?Math.max(Math.log10(e.att/100),0):1;e.cdm=e.pp?e.sc*e.pp[0]*4:0;e.cent=e.pp?e.sc*e.pp[1]*4:0;"),
("   dm:W.dm*(e.cnt.police+(wn?e.wDm:0)),","   dm:W.dm*(e.cnt.police+(wn?e.wDm:0)+e.cdm),"),
("   ent:W.ent*(wn?e.wEnt:0),","   ent:W.ent*((wn?e.wEnt:0)+e.cent),"),
("+e.k*1.5+e.sc*3;","+e.k*1.5+e.sc*3+e.cdm*3+e.cent*1.5;"),
("<dt>Why this score</dt>","${e.pp?`<dt>Audience mix</dt><dd>About ${Math.round(e.pp[0]*100)}% police and public safety, ${Math.round(e.pp[1]*100)}% enterprise security buyers (my estimate from the organiser’s profile). Big rooms of the right people now count, not only named organisations.</dd>`:''}<dt>Why this score</dt>"),
]
for a,b in R:
    assert s.count(a)==1,a
    s=s.replace(a,b)
open(h,'w').write(s)
print('ok')
