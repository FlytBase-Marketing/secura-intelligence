h='/home/user/secura-events/index.html';s=open(h).read()
R=[
("<label class=\"tog\"><input type=\"checkbox\" id=\"tWn\" checked>",
 "<label class=\"tog\"><input type=\"checkbox\" id=\"tAcc\" checked><span>Shortlist only events where at least one of your own accounts (police, security companies, partners, leads) is listed</span></label>\n<label class=\"tog\"><input type=\"checkbox\" id=\"tWn\" checked>"),
("if((per[e.co]||0)>=C||e.s<=0)continue;","if((per[e.co]||0)>=C||e.s<=0||(ac&&!own(e)))continue;"),
("for(const e of EV){if(SHORT.includes(e)||(per[e.co]||0)>=C)continue;","for(const e of EV){if(SHORT.includes(e)||(per[e.co]||0)>=C||(ac&&!own(e)))continue;"),
(" const N=+$('#sN').value,C=+$('#sC').value,per={};"," const N=+$('#sN').value,C=+$('#sC').value,per={},ac=$('#tAcc').checked,own=e=>e.cnt.police+e.cnt.secco+e.cnt.partner+e.cnt.lead>0;"),
("if(['tDef','tNeg','tWn','vx'].includes(t.id))all();","if(['tDef','tNeg','tWn','tAcc','vx'].includes(t.id))all();"),
("<dt>Why this score</dt>","<dt>Your accounts</dt><dd>${e.cnt.police+e.cnt.secco+e.cnt.partner+e.cnt.lead||'None'}${e.cnt.police+e.cnt.secco+e.cnt.partner+e.cnt.lead?'':' from your lists, so it stays off the shortlist while that rule is on'}</dd><dt>Why this score</dt>"),
]
for a,b in R:
    assert s.count(a)==1,a
    s=s.replace(a,b)
open(h,'w').write(s)
print('ok')
