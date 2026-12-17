import sys,re
p=sys.argv[1];s=open(p).read()
# 1. CSS
css='''
#dr .kp4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:14px 0}
#dr .kp4 div{border:1px solid var(--line);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column}
#dr .kp4 b{font-size:22px;line-height:1.1;font-variant-numeric:tabular-nums}#dr .kp4 span{font-size:12px;color:var(--mut)}
#dr .kp4 .hk{background:var(--ink);border-color:var(--ink)}#dr .kp4 .hk b{color:var(--card)}#dr .kp4 .hk span{color:var(--soft)}
#dr .hl{border:2px solid var(--ink);border-radius:10px;overflow:hidden;margin:14px 0}
#dr .hl>header{background:var(--ink);color:var(--card);padding:10px 14px;display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}
#dr .hl>header h3{margin:0;font-size:16px}#dr .hl>header span{font-size:12px;opacity:.8}
#dr .hl>.bd{padding:2px 14px 12px}
#dr .sg{background:var(--soft);border-radius:10px;padding:12px 14px;margin:14px 0}
#dr .sg>header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}#dr .sg>header h3{margin:0;font-size:16px}#dr .sg>header span{font-size:12px;color:var(--mut)}
#dr h4{margin:12px 0 4px;font-size:13.5px;display:flex;align-items:center;gap:7px}#dr h4 small{color:var(--mut);font-weight:500}
#dr ul.ol{list-style:none;padding:0;margin:0}#dr ul.ol li{border-top:1px solid var(--line);padding:7px 0;display:flex;gap:10px;justify-content:space-between;align-items:flex-start;font-size:13.5px}
#dr ul.ol li>div{display:flex;flex-direction:column;gap:1px;min-width:0}
#dr .cd{display:inline-block;width:9px;height:9px;border-radius:2px;flex:none}
#dr .l2{color:var(--mut);font-size:12.5px}
#dr .dk{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600}#dr .dk i{width:8px;height:8px;border-radius:50%;flex:none;box-sizing:border-box}
#dr .dk.ok{color:light-dark(#0E6B4A,#4ade80)}#dr .dk.ok i{background:#16A34A}
#dr .dk.no,#dr .dk.q{color:var(--mut);font-weight:500}#dr .dk.no i{border:1.5px solid var(--mut)}#dr .dk.q i{border:1.5px dashed #B08A2E}
#dr .tg{flex:none;font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:4px;white-space:nowrap}
#dr .tg.c{background:#0E6B4A;color:#fff}#dr .tg.b{border:1px solid var(--line);color:var(--mut)}#dr .tg.p{border:1px solid var(--line);color:var(--mut);background:var(--card)}#dr .tg.i{border:1px dashed #B08A2E;color:var(--mut);background:var(--card)}
#dr .ch{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin:10px 0 4px}
#dr .ch div{background:var(--card);border:1px solid #0E6B4A;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;font-size:13px}
#dr .ch small{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:light-dark(#0E6B4A,#4ade80)}
#dr .more{background:none;border:none;padding:6px 0;color:var(--acc);font-weight:600;font-size:13px;min-height:32px}
#dr details{margin:14px 0;border-top:1px solid var(--line);padding-top:10px}#dr summary{cursor:pointer;font-weight:600;font-size:14px}
#dr .empty{border:1px dashed var(--line);border-radius:8px;padding:10px 12px;color:var(--mut);font-size:13.5px;margin:10px 0 0}
'''
s=s.replace('#dr.on{transform:none}','#dr.on{transform:none}'+css,1)
s=s.replace('width:min(520px,100%)','width:min(620px,100%)',1)
# 2. split drawer: header + new account sections + details
a=s.index(" <dl><dt>Size</dt>"); b=s.index("${!e.a.length&&!e.x.length&&!e.wn.length?")
b=s.index("`;",b)
old=s[a:b]
dl=old[:old.index("</dl>")+5]
links=old[old.index("</dl>")+5:old.index("${acHTML(e)}")]
new=(" <p class=\"note\" style=\"margin:6px 0 0\">${esc(e.d)} · ${esc(e.c)}</p>\n ${accHTML(e)}\n"
     " <details><summary>About this event and its score</summary>"+dl.strip()+"\n"+links.strip()+"</details>")
s=s[:a]+new+s[b:]
# 3. accHTML function + data load
fn=r'''
// drawer accounts: 2027 hitlist vs signals from past editions (one row per organisation)
const CB=[['ps','Police and public safety','#1F4FC9'],['secco','Security majors','#7C5A10'],['ent','Enterprise security leaders','#86A6EE'],['gov','Government and agencies','#8E949C'],['lead','Your leads','#C9A227'],['integ','Integrators and drone providers','#0891B2'],['partner','Partners','#6B3FC0'],['sectech','Security tech','#B9A5E6'],['comp','Drone competitors','#C8481F'],['cuas','Counter-drone','#EFA07C']];
const CBM=Object.fromEntries(CB.map(c=>[c[0],c]));
const SKG=[['spk','Past speakers'],['exh','Past exhibitors and sponsors'],['att','Past attendees and organiser lists'],['inf','Inferred, not confirmed by name']];
let ROWS={};const OPEN=new Set();const PER=6;
function dk(r){return r.bd?`<span class="dk ${r.bd[1]}"><i></i>${esc(r.bd[0])}</span>`:''}
function orgName(r){return `${r.l?`<a href="${esc(r.l)}" target="_blank" rel="noopener"><b>${esc(r.o)}</b></a>`:`<b>${esc(r.o)}</b>`}${r.s?` <span class="note">${esc(r.s)}</span>`:''}`}
function grpHTML(key,label,list,rowFn,dot){if(!list.length)return'';const op=OPEN.has(key),L=op?list:list.slice(0,PER);
 return `<h4>${dot?`<span class="cd" style="background:${dot}"></span>`:''}${esc(label)} <small>${list.length}</small></h4><ul class="ol">${L.map(rowFn).join('')}</ul>${list.length>PER?`<button class="more" data-more="${key}">${op?'Show fewer':'Show all '+list.length}</button>`:''}`}
function accHTML(e){
 const R=(ROWS[e.id]||{}).rows||[],H=R.filter(r=>r.h),S=R.filter(r=>!r.h),ks=e.ks||[];
 const nOk=R.filter(r=>r.bd&&r.bd[1]=='ok').length,nCh=ks.length;
 const hrow=r=>`<li><div><span>${orgName(r)}</span>${dk(r)}${[r.p,r.d,r.src].filter(Boolean).length?`<span class="l2">${esc([r.p,r.d,r.src].filter(Boolean).join(' · '))}</span>`:''}</div><span style="display:flex;gap:5px;flex:none">${r.bk?`<span class="tg b">Back from ${esc(r.bk)}</span>`:''}<span class="tg c">2027 ${esc(r.h)}</span></span></li>`;
 const srow=r=>{const c=CBM[r.b]||CB[0],l2=[r.p,r.d].filter(Boolean).join(' · ')||r.src||'';
  return `<li><div><span style="display:flex;gap:7px;align-items:center"><span class="cd" style="background:${c[2]}"></span><span>${orgName(r)} <span class="note">${esc(c[1])}</span></span></span><span style="padding-left:16px">${dk(r)}</span>${l2?`<span class="l2" style="padding-left:16px">${esc(l2)}</span>`:''}</div><span class="tg ${r.k=='inf'?'i':'p'}">${r.k=='inf'?'Inferred':esc((r.pr||'')+' '+(r.y||''))}</span></li>`};
 return `<div class="kp4"><div class="hk"><b>${H.length}</b><span>on the 2027 hitlist</span></div><div><b>${S.length}</b><span>signals from past editions</span></div><div><b style="color:light-dark(#0E6B4A,#4ade80)">${nOk}</b><span>confirmed dock users</span></div><div><b>${nCh}</b><span>champions spoke before</span></div></div>
 <section class="hl"><header><h3>2027 hitlist <span style="opacity:.7;font-weight:500">${H.length}</span></h3><span>Confirmed for the 2027 edition.</span></header><div class="bd">
 ${H.length?CB.map(c=>grpHTML(e.id+'h'+c[0],c[1],H.filter(r=>r.b==c[0]),hrow,c[2])).join(''):'<p class="empty">No 2027 names yet from your accounts. Use the signals below, and check back when the 2027 programme or exhibitor list is out.</p>'}
 </div></section>
 <section class="sg"><header><h3>Signals from past editions <span class="note" style="font-weight:500">${S.length}</span></h3><span>Who came before. Not confirmed for 2027.</span></header>
 ${ks.length?`<div class="ch">${ks.map(k=>`<div><small>${k[3]=='c'?'Champion speaking, '+esc(k[2]):'Champion likely, '+esc(k[2])}</small><b>${esc(k[0])}</b><span class="note">${esc(k[1])}</span>${k[4]?`<a href="${esc(k[4])}" target="_blank" rel="noopener" style="font-size:12px">source</a>`:''}</div>`).join('')}</div>`:''}
 ${e.ds?`<h4>Past drone sessions</h4><p style="margin:0;font-size:13.5px">${esc(e.ds)}</p>`:''}
 ${SKG.map(([k,l])=>grpHTML(e.id+'s'+k,l,S.filter(r=>r.k==k),srow)).join('')}
 ${!R.length?'<p class="empty">No matches found on public lists yet. That is not a no.</p>':''}
 </section>
 ${(ROWS[e.id]||{}).lines?`<p class="note" style="font-size:12.5px">${ROWS[e.id].lines} list lines merged into ${ROWS[e.id].orgs} organisations. An organisation on the 2027 list shows only in the hitlist, with past years as a tag.</p>`:''}`;
}
'''
s=s.replace("// drawer\nfunction open(id){",fn+"// drawer\nlet CUR=null;\nfunction open(id){",1)
s=s.replace("const e=EV.find(x=>x.id==id);if(!e)return;","const e=EV.find(x=>x.id==id);if(!e)return;const same=CUR==e.id;CUR=e.id;if(!same)OPEN.clear();const sc=$('#dr').scrollTop;",1)
s=s.replace("$('#dr').classList.add('on');$('#drx').focus();","$('#dr').classList.add('on');if(same)$('#dr').scrollTop=sc;else{$('#dr').scrollTop=0;$('#drx').focus()}",1)
# more-button click
s=s.replace(" if(b?.id=='drx'){"," if(b?.dataset?.more){const k=b.dataset.more;OPEN.has(k)?OPEN.delete(k):OPEN.add(k);open(CUR);return}\n if(b?.id=='drx'){",1)
# load rows (non-blocking)
s=s.replace("fetch('events.json')","fetch('drawer-rows.json').then(r=>r.json()).then(d=>{ROWS=d}).catch(()=>{});\nfetch('events.json')",1)
open(p,'w').write(s)
print('ok')
