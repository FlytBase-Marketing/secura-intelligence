<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Event drawer: hitlist and signals</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<style>
body{margin:0;background:#F6F6F3}
a{color:#1F4FC9}a:hover{color:#163A94}
button{font-family:inherit;cursor:pointer}
.ul{list-style:none;margin:0;padding:0}
.hit li{border-top:1px solid #ECECE7}
.sig li{border-top:1px solid #E2E1DA}
</style>
</helmet>
<div style="width: 760px; box-sizing: border-box; background: #FFFFFF; font-family: Inter, system-ui, sans-serif; color: #17191C; padding: 32px 36px 40px; display: flex; flex-direction: column; gap: 26px; font-size: 14px; line-height: 1.45">
  <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap">
    <div style="display: flex; gap: 6px; background: #F1F1EC; padding: 4px; border-radius: 8px">
      <sc-for list="{{tabs}}" as="t" hint-placeholder-count="2">
        <button onClick="{{t.pick}}" aria-pressed="{{t.on}}" style="{{t.style}}">{{t.label}}</button>
      </sc-for>
    </div>
    <div style="display: flex; gap: 6px; font-size: 12px; font-weight: 600">
      <span style="padding: 4px 10px; border-radius: 999px; background: #17191C; color: #FFFFFF">Rank {{e.rank}} of 158</span>
      <span style="padding: 4px 10px; border-radius: 999px; background: #F1F1EC; color: #3F434A">{{e.region}}</span>
    </div>
  </div>
  <header style="display: flex; flex-direction: column; gap: 4px">
    <h1 style="margin: 0; font-size: 30px; line-height: 1.15; font-weight: 700; letter-spacing: -0.01em">{{e.name}}</h1>
    <p style="margin: 0; color: #4A4F57">{{e.when}} · {{e.where}}</p>
  </header>
  <section style="background: #F6F6F3; border-radius: 10px; padding: 18px 20px; display: flex; flex-direction: column; gap: 8px">
    <h2 style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #5E636B">Why go</h2>
    <ul style="margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px">
      <sc-for list="{{e.why}}" as="w" hint-placeholder-count="3"><li>{{w}}</li></sc-for>
    </ul>
    <p style="margin: 4px 0 0; color: #5E636B; font-size: 13px">{{e.size}}</p>
  </section>
  <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px">
    <div style="border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; background: #17191C; color: #FFFFFF">
      <b style="font-size: 26px; line-height: 1.1; font-variant-numeric: tabular-nums">{{nHit}}</b>
      <span style="font-size: 12px; color: #D5D7DB">on the 2027 hitlist</span>
    </div>
    <div style="border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; background: #F3F2EE">
      <b style="font-size: 26px; line-height: 1.1; font-variant-numeric: tabular-nums">{{nSig}}</b>
      <span style="font-size: 12px; color: #5E636B">signals from past editions</span>
    </div>
    <div style="border: 1px solid #E3E3DE; border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px">
      <b style="font-size: 26px; line-height: 1.1; font-variant-numeric: tabular-nums; color: #0E6B4A">{{nVer}}</b>
      <span style="font-size: 12px; color: #5E636B">confirmed dock users</span>
    </div>
    <div style="border: 1px solid #E3E3DE; border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px">
      <b style="font-size: 26px; line-height: 1.1; font-variant-numeric: tabular-nums">{{nChamp}}</b>
      <span style="font-size: 12px; color: #5E636B">champions spoke before</span>
    </div>
  </div>

  <section style="border: 2px solid #17191C; border-radius: 12px; overflow: hidden">
    <div style="background: #17191C; color: #FFFFFF; padding: 14px 20px; display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap">
      <h2 style="margin: 0; font-size: 18px; font-weight: 700; letter-spacing: 0.01em">2027 hitlist <span style="font-weight: 500; color: #C9CCD1">{{nHit}}</span></h2>
      <span style="font-size: 12.5px; color: #D5D7DB">Confirmed for the 2027 edition. Book meetings with these.</span>
    </div>
    <div style="padding: 6px 20px 18px; display: flex; flex-direction: column">
      <sc-if value="{{noHit}}" hint-placeholder-val="{{ false }}">
        <p style="margin: 12px 0 0; padding: 14px 16px; border: 1px dashed #B9BBB4; border-radius: 8px; color: #4A4F57">No 2027 names yet. The current exhibitor list has none of your accounts and the 2027 programme isn't out. Use the signals below to decide, and check back when the programme is published.</p>
      </sc-if>
      <sc-for list="{{hit}}" as="g" hint-placeholder-count="3">
        <div style="display: flex; flex-direction: column">
          <h3 style="margin: 14px 0 6px; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 8px"><span style="{{g.dot}}"></span>{{g.label}} <span style="color: #5E636B; font-weight: 500">{{g.count}}</span></h3>
          <ul class="ul hit">
            <sc-for list="{{g.rows}}" as="r" hint-placeholder-count="3">
              <li style="padding: 9px 0; display: flex; gap: 12px; justify-content: space-between; align-items: flex-start">
                <div style="display: flex; flex-direction: column; gap: 1px; min-width: 0">
                  <span><b style="font-weight: 600">{{r.o}}</b> <span style="color: #5E636B">{{r.s}}</span></span>
                  <sc-if value="{{r.bdg}}" hint-placeholder-val="{{ false }}"><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: {{r.bc}}"><span style="{{r.bd}}"></span>{{r.bt}}</span></sc-if>
                  <span style="color: #4A4F57; font-size: 12.5px">{{r.line2}}</span>
                </div>
                <div style="display: flex; gap: 6px; align-items: center; flex-shrink: 0; font-size: 11.5px; font-weight: 600">
                  <sc-if value="{{r.back}}" hint-placeholder-val="{{ false }}"><span style="padding: 2px 8px; border-radius: 4px; color: #4A4F57; border: 1px solid #D3D3CC">Back from {{r.back}}</span></sc-if>
                  <span style="padding: 3px 9px; border-radius: 4px; background: #0E6B4A; color: #FFFFFF">2027 {{r.hr}}</span>
                </div>
              </li>
            </sc-for>
          </ul>
          <sc-if value="{{g.more}}" hint-placeholder-val="{{ false }}">
            <button onClick="{{g.toggle}}" style="align-self: flex-start; background: none; border: none; padding: 8px 0; color: #1F4FC9; font-size: 13px; font-weight: 600; min-height: 36px">{{g.moreLabel}}</button>
          </sc-if>
        </div>
      </sc-for>
    </div>
  </section>

  <section style="background: #F3F2EE; border-radius: 12px; padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 4px">
    <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap">
      <h2 style="margin: 0; font-size: 18px; font-weight: 700; color: #3F434A">Signals from past editions <span style="font-weight: 500; color: #5E636B">{{nSig}}</span></h2>
      <span style="font-size: 12.5px; color: #5E636B">Who came before. Not confirmed for 2027.</span>
    </div>
    <sc-if value="{{hasChamp}}" hint-placeholder-val="{{ true }}">
      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 12px">
        <sc-for list="{{e.ks}}" as="k" hint-placeholder-count="2">
          <div style="background: #FFFFFF; border: 1px solid #0E6B4A; border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 3px">
            <span style="align-self: flex-start; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #0E6B4A">Champion spoke in {{k.yr}}</span>
            <b style="font-size: 15px">{{k.name}}</b>
            <span style="color: #4A4F57; font-size: 13px">{{k.role}}</span>
          </div>
        </sc-for>
      </div>
    </sc-if>
    <sc-if value="{{hasSes}}" hint-placeholder-val="{{ true }}">
      <div style="margin-top: 12px; display: flex; flex-direction: column; gap: 4px">
        <h3 style="margin: 0 0 2px; font-size: 14px; font-weight: 600">Past drone sessions</h3>
        <sc-for list="{{e.ses}}" as="x" hint-placeholder-count="1"><p style="margin: 0; color: #3F434A">{{x}}</p></sc-for>
      </div>
    </sc-if>
    <sc-for list="{{sig}}" as="g" hint-placeholder-count="3">
      <div style="display: flex; flex-direction: column; margin-top: 12px">
        <h3 style="margin: 0 0 6px; font-size: 14px; font-weight: 600">{{g.label}} <span style="color: #5E636B; font-weight: 500">{{g.count}}</span></h3>
        <ul class="ul sig">
          <sc-for list="{{g.rows}}" as="r" hint-placeholder-count="3">
            <li style="padding: 8px 0; display: flex; gap: 12px; justify-content: space-between; align-items: flex-start">
              <div style="display: flex; flex-direction: column; gap: 1px; min-width: 0">
                <span style="display: flex; gap: 7px; align-items: center"><span style="{{r.dot}}"></span><b style="font-weight: 600; color: #2B2E33">{{r.o}}</b> <span style="color: #5E636B">{{r.tl}}</span></span>
                <span style="padding-left: 16px"><sc-if value="{{r.bdg}}" hint-placeholder-val="{{ false }}"><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: {{r.bc}}"><span style="{{r.bd}}"></span>{{r.bt}}</span></sc-if></span>
                <span style="color: #4A4F57; font-size: 12.5px; padding-left: 16px">{{r.line2}}</span>
              </div>
              <span style="{{r.yrStyle}}">{{r.yrLabel}}</span>
            </li>
          </sc-for>
        </ul>
        <sc-if value="{{g.more}}" hint-placeholder-val="{{ false }}">
          <button onClick="{{g.toggle}}" style="align-self: flex-start; background: none; border: none; padding: 8px 0; color: #1F4FC9; font-size: 13px; font-weight: 600; min-height: 36px">{{g.moreLabel}}</button>
        </sc-if>
      </div>
    </sc-for>
  </section>

  <section style="border-top: 1px solid #E3E3DE; padding-top: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: #4A4F57">
    <h2 style="margin: 0 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #5E636B">Data quality</h2>
    <p style="margin: 0"><b style="color: #17191C">{{e.lines}} lines merged into {{e.orgs}} organisations.</b> An organisation on the 2027 list shows only in the hitlist, with its past years as a tag.</p>
    <p style="margin: 0"><b style="color: #17191C">Read so far:</b> {{e.cov}}</p>
    <p style="margin: 0"><b style="color: #17191C">Still to do:</b> {{e.todo}}</p>
  </section>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"rowsPerGroup":{"editor":"int","default":5,"min":2,"max":40,"section":"Layout"},"$preview":{"width":760,"height":3450}}'>
const DATA = __DATA__;
const B = __B__;
const BD={ok:['#0E6B4A','width:8px;height:8px;border-radius:50%;background:#16A34A'],no:['#4A4F57','width:8px;height:8px;border-radius:50%;box-sizing:border-box;border:1.5px solid #6B7078'],q:['#6B5416','width:8px;height:8px;border-radius:50%;box-sizing:border-box;border:1.5px dashed #B08A2E']};
const SK = [['spk','Past speakers'],['exh','Past exhibitors and sponsors'],['att','Past attendees and organiser lists'],['inf','Inferred, not confirmed by name']];
class Component extends DCLogic {
  constructor(p){super(p);this.state={ev:'gsx',open:{}};}
  renderVals(){
    const s=this.state, e=DATA[s.ev], per=this.props.rowsPerGroup ?? 5, col={}, lab={};
    B.forEach(b=>{col[b[0]]=b[2];lab[b[0]]=b[1]});
    const dot=(c)=>'display:inline-block;width:9px;height:9px;border-radius:2px;flex-shrink:0;background:'+c;
    const btn=(on)=>'border:none;border-radius:6px;padding:8px 14px;font-size:13px;font-weight:600;min-height:36px;'+(on?'background:#FFFFFF;color:#17191C;box-shadow:0 1px 2px rgba(0,0,0,.12)':'background:transparent;color:#4A4F57');
    const lim=(key,all)=>{const open=!!s.open[key];return {count:all.length,more:all.length>per,moreLabel:open?'Show fewer':'Show all '+all.length,
      toggle:()=>this.setState({open:{...s.open,[key]:!open}}),list:open?all:all.slice(0,per)}};
    const H=e.rows.filter(r=>r.hit), S=e.rows.filter(r=>!r.hit);
    const hit=B.map(([k,label,c])=>{const L=lim('h'+k,H.filter(r=>r.b==k));return {...L,label,dot:dot(c),
      rows:L.list.map(r=>({...r,bc:(BD[r.bk]||BD.ok)[0],bd:(BD[r.bk]||BD.ok)[1],line2:[r.ppl,r.det,r.src].filter(Boolean).join(' · ')}))}}).filter(g=>g.count);
    const sig=SK.map(([k,label])=>{const L=lim('s'+k,S.filter(r=>r.sk==k));return {...L,label,
      rows:L.list.map(r=>({...r,bc:(BD[r.bk]||BD.ok)[0],bd:(BD[r.bk]||BD.ok)[1],dot:dot(col[r.b]),tl:lab[r.b],yrLabel:r.sk=='inf'?'Inferred':r.pr+' '+r.yr,
        yrStyle:'flex-shrink:0;font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:4px;color:#4A4F57;background:#FFFFFF;border:1px '+(r.sk=='inf'?'dashed #B08A2E':'solid #D3D3CC'),
        line2:[r.ppl,r.det].filter(Boolean).join(' · ')||r.src}))}}).filter(g=>g.count);
    return {e,hit,sig,nHit:H.length,nSig:S.length,noHit:H.length==0,nVer:e.rows.filter(r=>r.bk=='ok').length,
      nChamp:e.ks.length,hasChamp:e.ks.length>0,hasSes:e.ses.length>0,
      tabs:[['gsx','GSX'],['iacp','IACP'],['ets','Emergency Tech Show'],['nss','Nordic Summit']].map(([k,l])=>({label:l,on:s.ev==k,style:btn(s.ev==k),pick:()=>this.setState({ev:k,open:{}})}))};
  }
}
</script>
</body>
</html>
