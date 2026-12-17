<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Event page: hitlist and signals tables</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<style>
body{margin:0;background:#F6F6F3}
button{font-family:inherit;cursor:pointer}
.t{width:100%;border-collapse:separate;border-spacing:0;overflow:clip;font-size:13px}
.t th{text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;color:#5E636B;font-weight:600;padding:10px 12px;border-bottom:1px solid #D9D9D2}
.t td{padding:10px 12px;border-bottom:1px solid #ECECE7;vertical-align:top}
.s td{border-bottom-color:#E2E1DA}
</style>
</helmet>
<div style="box-sizing: border-box; min-height: 100vh; background: #F6F6F3; font-family: Inter, system-ui, sans-serif; color: #17191C; font-size: 14px; line-height: 1.45; padding: 32px 24px">
<div style="max-width: 1280px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start">
  <aside style="flex: 1 1 300px; max-width: 360px; display: flex; flex-direction: column; gap: 18px">
    <div style="display: flex; flex-wrap: wrap; gap: 4px; background: #EAEAE4; padding: 4px; border-radius: 8px; align-self: flex-start">
      <sc-for list="{{tabs}}" as="t" hint-placeholder-count="2">
        <button onClick="{{t.pick}}" aria-pressed="{{t.on}}" style="{{t.style}}">{{t.label}}</button>
      </sc-for>
    </div>
    <div style="display: flex; flex-direction: column; gap: 4px">
      <span style="font-size: 12px; font-weight: 600; color: #5E636B">Rank {{e.rank}} of 158 · {{e.region}}</span>
      <h1 style="margin: 0; font-size: 28px; line-height: 1.15; font-weight: 700; letter-spacing: -0.01em">{{e.name}}</h1>
      <p style="margin: 0; color: #4A4F57">{{e.when}} · {{e.where}}</p>
    </div>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
      <div style="border-radius: 10px; padding: 12px 14px; background: #17191C; color: #FFFFFF; display: flex; flex-direction: column"><b style="font-size: 24px">{{nHit}}</b><span style="font-size: 12px; color: #D5D7DB">2027 hitlist</span></div>
      <div style="border-radius: 10px; padding: 12px 14px; background: #EAE9E3; display: flex; flex-direction: column"><b style="font-size: 24px">{{nSig}}</b><span style="font-size: 12px; color: #4A4F57">past signals</span></div>
    </div>
    <section style="background: #FFFFFF; border-radius: 10px; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px">
      <h2 style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #5E636B">Why go</h2>
      <ul style="margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px">
        <sc-for list="{{e.why}}" as="w" hint-placeholder-count="3"><li>{{w}}</li></sc-for>
      </ul>
    </section>
    <section style="display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: #4A4F57">
      <span><b style="color: #17191C">Size:</b> {{e.size}}</span>
      <span><b style="color: #17191C">Merged:</b> {{e.lines}} lines into {{e.orgs}} organisations</span>
      <span><b style="color: #17191C">Still to do:</b> {{e.todo}}</span>
    </section>
  </aside>
  <main style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
    <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center">
      <span style="font-size: 12.5px; color: #5E636B; margin-right: 4px">Type</span>
      <sc-for list="{{chips}}" as="c" hint-placeholder-count="6">
        <button onClick="{{c.pick}}" aria-pressed="{{c.on}}" style="{{c.style}}"><span style="{{c.dot}}"></span>{{c.label}}</button>
      </sc-for>
    </div>
    <section style="background: #FFFFFF; border: 2px solid #17191C; border-radius: 12px; overflow: hidden">
      <div style="background: #17191C; color: #FFFFFF; padding: 14px 20px; display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px">
        <h2 style="margin: 0; font-size: 18px; font-weight: 700">2027 hitlist <span style="font-weight: 500; color: #C9CCD1">{{hitN}}</span></h2>
        <span style="font-size: 12.5px; color: #D5D7DB">Confirmed for 2027. Book meetings with these.</span>
      </div>
      <div style="padding: 4px 8px 8px; overflow-x: auto">
        <sc-if value="{{noHit}}" hint-placeholder-val="{{ false }}">
          <p style="margin: 12px; padding: 14px 16px; border: 1px dashed #B9BBB4; border-radius: 8px; color: #4A4F57">No 2027 names here yet. Check back when the 2027 programme and exhibitor list are out.</p>
        </sc-if>
        <table class="t">
          <thead><tr><th scope="col" style="width: 30%">Organisation</th><th scope="col" style="width: 18%">Type</th><th scope="col" style="width: 14%">2027 role</th><th scope="col" style="width: 12%">Back from</th><th scope="col" style="width: 26%">Contacts and notes</th></tr></thead>
          <tbody>
            <sc-for list="{{hit}}" as="r" hint-placeholder-count="6">
              <tr>
                <td><b style="font-weight: 600">{{r.o}}</b><sc-if value="{{r.bdg}}" hint-placeholder-val="{{ false }}"><br><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: {{r.bc}}"><span style="{{r.bd}}"></span>{{r.bt}}</span></sc-if></td>
                <td><span style="display: inline-flex; gap: 6px; align-items: center"><span style="{{r.dot}}"></span>{{r.tl}}</span></td>
                <td><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: #0E6B4A; color: #FFFFFF; font-size: 12px; font-weight: 600">{{r.hr}}</span></td>
                <td style="color: #4A4F57">{{r.backT}}</td>
                <td style="color: #4A4F57">{{r.note}}</td>
              </tr>
            </sc-for>
          </tbody>
        </table>
      </div>
    </section>
    <section style="background: #EFEEE9; border-radius: 12px; padding: 16px 20px 12px; display: flex; flex-direction: column; gap: 12px">
      <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px">
        <h2 style="margin: 0; font-size: 18px; font-weight: 700; color: #3F434A">Signals from past editions <span style="font-weight: 500; color: #5E636B">{{sigN}}</span></h2>
        <span style="font-size: 12.5px; color: #5E636B">Who came before. Not confirmed for 2027.</span>
      </div>
      <sc-if value="{{hasChamp}}" hint-placeholder-val="{{ true }}">
        <div style="display: flex; flex-wrap: wrap; gap: 8px">
          <sc-for list="{{e.ks}}" as="k" hint-placeholder-count="2">
            <span style="background: #FFFFFF; border: 1px solid #0E6B4A; border-radius: 8px; padding: 8px 12px; font-size: 13px"><b style="color: #0E6B4A">Champion, {{k.yr}}:</b> {{k.name}}, {{k.role}}</span>
          </sc-for>
        </div>
      </sc-if>
      <sc-if value="{{hasSes}}" hint-placeholder-val="{{ true }}">
        <div style="background: #FFFFFF; border-radius: 8px; padding: 10px 14px; font-size: 13px; color: #3F434A; display: flex; flex-direction: column; gap: 2px">
          <b style="color: #17191C">Past drone sessions</b>
          <sc-for list="{{e.ses}}" as="x" hint-placeholder-count="1"><span>{{x}}</span></sc-for>
        </div>
      </sc-if>
      <div style="display: flex; flex-wrap: wrap; gap: 6px">
        <sc-for list="{{kinds}}" as="c" hint-placeholder-count="4">
          <button onClick="{{c.pick}}" aria-pressed="{{c.on}}" style="{{c.style}}">{{c.label}} <span style="opacity: .75">{{c.count}}</span></button>
        </sc-for>
      </div>
      <div style="overflow-x: auto">
        <table class="t s">
          <thead><tr><th scope="col" style="width: 28%">Organisation</th><th scope="col" style="width: 17%">Type</th><th scope="col" style="width: 15%">Signal</th><th scope="col" style="width: 10%">Year</th><th scope="col" style="width: 30%">Why it matters</th></tr></thead>
          <tbody>
            <sc-for list="{{sig}}" as="r" hint-placeholder-count="8">
              <tr>
                <td><b style="font-weight: 600; color: #2B2E33">{{r.o}}</b><sc-if value="{{r.bdg}}" hint-placeholder-val="{{ false }}"><br><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: {{r.bc}}"><span style="{{r.bd}}"></span>{{r.bt}}</span></sc-if></td>
                <td><span style="display: inline-flex; gap: 6px; align-items: center"><span style="{{r.dot}}"></span>{{r.tl}}</span></td>
                <td>{{r.kl}}</td>
                <td><span style="{{r.yrStyle}}">{{r.yrL}}</span></td>
                <td style="color: #4A4F57">{{r.note}}</td>
              </tr>
            </sc-for>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":2400}}'>
const DATA = __DATA__;
const B = __B__;
const SHORT = {ps:'Police and public safety',secco:'Security major',ent:'Enterprise CSO',gov:'Government',lead:'Your lead',integ:'Integrator',partner:'Partner',sectech:'Security tech',comp:'Drone competitor',cuas:'Counter-drone'};
const BD={ok:['#0E6B4A','width:8px;height:8px;border-radius:50%;background:#16A34A'],no:['#4A4F57','width:8px;height:8px;border-radius:50%;box-sizing:border-box;border:1.5px solid #6B7078'],q:['#6B5416','width:8px;height:8px;border-radius:50%;box-sizing:border-box;border:1.5px dashed #B08A2E']};
const KL = {spk:'Past speaker',exh:'Past exhibitor',att:'Past attendee',inf:'Inferred'};
class Component extends DCLogic {
  constructor(p){super(p);this.state={ev:'gsx',f:'all',k:'all'};}
  renderVals(){
    const s=this.state, e=DATA[s.ev], col={};B.forEach(b=>col[b[0]]=b[2]);
    const dot=(c)=>'display:inline-block;width:9px;height:9px;border-radius:2px;flex-shrink:0;background:'+c;
    const btn=(on)=>'border:none;border-radius:6px;padding:8px 14px;font-size:13px;font-weight:600;min-height:36px;'+(on?'background:#FFFFFF;color:#17191C;box-shadow:0 1px 2px rgba(0,0,0,.12)':'background:transparent;color:#4A4F57');
    const chip=(on)=>'display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:600;min-height:34px;border:1px solid '+(on?'#17191C;background:#17191C;color:#FFFFFF':'#D3D3CC;background:#FFFFFF;color:#3F434A');
    const R=e.rows.filter(r=>s.f=='all'||r.b==s.f);
    const chips=[{k:'all',label:'All',dot:'display:none'}].concat(B.filter(b=>e.rows.some(r=>r.b==b[0])).map(b=>({k:b[0],label:SHORT[b[0]],dot:dot(b[2])})))
      .map(c=>({...c,on:s.f==c.k,style:chip(s.f==c.k),pick:()=>this.setState({f:c.k})}));
    const S0=R.filter(r=>!r.hit);
    const kinds=[{k:'all',label:'All signals',count:S0.length}].concat(['spk','exh','att','inf'].map(k=>({k,label:KL[k]+'s',count:S0.filter(r=>r.sk==k).length})).filter(c=>c.count))
      .map(c=>({...c,on:s.k==c.k,style:chip(s.k==c.k),pick:()=>this.setState({k:c.k})}));
    const hit=R.filter(r=>r.hit).map(r=>({...r,bc:(BD[r.bk]||BD.ok)[0],bd:(BD[r.bk]||BD.ok)[1],dot:dot(col[r.b]),tl:SHORT[r.b],backT:r.back||'New',note:[r.ppl,r.det].filter(Boolean).join(' · ')||'–'}));
    const sig=S0.filter(r=>s.k=='all'||r.sk==s.k).map(r=>({...r,bc:(BD[r.bk]||BD.ok)[0],bd:(BD[r.bk]||BD.ok)[1],dot:dot(col[r.b]),tl:SHORT[r.b],kl:KL[r.sk]||'Listed',yrL:r.sk=='inf'?'–':r.yr,
      yrStyle:'display:inline-block;padding:2px 8px;border-radius:4px;font-size:12px;font-weight:600;color:#4A4F57;background:#FFFFFF;border:1px '+(r.sk=='inf'?'dashed #B08A2E':'solid #D3D3CC'),
      note:[r.ppl,r.det].filter(Boolean).join(' · ')||r.src}));
    return {e,chips,kinds,hit,sig,hitN:hit.length,sigN:S0.length,noHit:hit.length==0,nHit:e.rows.filter(r=>r.hit).length,nSig:e.rows.filter(r=>!r.hit).length,
      hasChamp:e.ks.length>0,hasSes:e.ses.length>0,
      tabs:[['gsx','GSX'],['iacp','IACP'],['ets','Emergency Tech'],['nss','Nordic Summit']].map(([k,l])=>({label:l,on:s.ev==k,style:btn(s.ev==k),pick:()=>this.setState({ev:k,f:'all',k:'all'})}))};
  }
}
</script>
</body>
</html>
