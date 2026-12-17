import json,re
d=json.load(open('/tmp/dz/clean.json'))
B=[('ps','Police and public safety','#1F4FC9'),('secco','Security majors','#7C5A10'),('ent','Enterprise security leaders','#86A6EE'),('gov','Government and agencies','#8E949C'),('lead','Your leads','#C9A227'),('integ','Integrators and drone providers','#0891B2'),('partner','Partners','#6B3FC0'),('sectech','Security tech','#B9A5E6'),('comp','Drone competitors','#C8481F'),('cuas','Counter-drone','#EFA07C')]
def kind(role):
    if role in('Speaker','Keynote'): return 'spk'
    if role in('Exhibitor','Sponsor','Partner','Host','Organiser'): return 'exh'
    return 'att'
def badge(r):
    ib=r.get('ib') or {}
    if r['ver']: return {'bdg':True,'bt':'Verified DJI dock user','bk':'ok'}
    if ib.get('st')=='Has a dock': return {'bdg':True,'bt':'Has a dock (from your inbound)','bk':'ok'}
    if ib.get('st')=='No dock yet': return {'bdg':True,'bt':'No dock yet (from your inbound)','bk':'no'}
    if ib.get('st')=='Not clear': return {'bdg':True,'bt':'Dock status not clear (from your inbound)','bk':'q'}
    return {'bdg':False,'bt':'','bk':''}
def pack(k,rank,why,kp):
    e=d[k];order={b[0]:i for i,b in enumerate(B)}
    rows=[]
    for r in sorted(e['rows'],key=lambda r:(order[r['cat']],not (r['ver'] or (r.get('ib') or {}).get('st')=='Has a dock'),{'dock':0,'drone':1,'plan':2}.get(r['sigk'],3))):
        ppl=r['people']
        for nm,org in kp:
            if (org.lower() in r['org'].lower() or r['org'].lower() in org.lower()) and nm not in ppl:
                ppl=(ppl+'; ' if ppl else '')+nm+' (named in your sheet)'
        past=r['past']
        if r['evk']=='i': sk='inf'
        elif past: sk=kind(past[0][1])
        else: sk=''
        rows.append({'o':r['org'],'s':r['sub'],'b':r['cat'],'ver':r['ver'],'sk2':r['sigk'],'hit':r['hit'],'hr':' + '.join(r['hitRole']),
                     'yr':past[0][0] if past else '','pr':past[0][1] if past else '','sk':sk,
                     'back':(', '.join(sorted({p[0] for p in past}))) if (r['hit'] and past) else '',
                     'src':r['src'][0] if r['src'] else '','ppl':ppl,'det':('' if r['ver'] else r['sigt']) if not r.get('ib') else r['ib']['how']+' · Inbound lead, '+r['ib']['stage'].lower(),
                     **badge(r)})
    ses=[x for x in [e['ds']] if x]
    return {'name':e['n'],'when':e['d']+' 2027','where':e['c'],'region':e['r'],'rank':rank,'size':e['sz'],'why':why,'ks':e['ks'],'ses':ses,
            'rows':rows,'lines':e['lines'],'orgs':e['orgs'],'cov':e['cpl'],'todo':e['todo']}
DATA={'ets':pack('120',4,['The biggest room of UK police drone leaders in 2026: 8 dock users and 14 more forces and fire services flying drones.','Taryn Evans and Simon Bachelor both spoke in 2026.','Nothing is confirmed for 2027 yet, so today this is all signal and no hitlist.'],[('Chris Stagg','Hampshire Constabulary'),('Tom Joyce','North Yorkshire Police')]),
      'nss':pack('174',6,['The whole event is about drones. 2027 talks include the Swedish police on drone policing, FIFA, UEFA and CISA.','21 organisations are on the 2027 list, including Spanish National Police (a verified DJI dock user) and the Dutch and Swedish police.','Small: about 300 people (an estimate), and 4 of the 21 are drone or counter-drone vendors.'],[]),
      'iacp':pack('122',2,["The world's largest police conference: 16,000+ law enforcement people and 600+ vendors, with delegations from four continents.",'Chula Vista PD, which has a dock and trialled FlytBase, spoke in 2026.','The 2027 hitlist is mostly vendors: 6 drone competitors and 4 counter-drone firms are confirmed, and no police accounts yet.'],[]),
      'gsx':pack('105',1,['16,500+ people in 2026: 51% end users, 27% executives including CSOs.','The 2027 hitlist already has 22 names, led by 10 security majors such as Allied Universal, GardaWorld and Securitas.','No confirmed dock users. Your inbound shows Securitas has no dock yet (Belgium, UK, Chile); only Atlanta PD runs docks (Skydio, my research).'],[('Youssouf Camara','GardaWorld'),('Rachelle Loyear','Allied Universal')])}
open('/tmp/dz/data.js','w').write(json.dumps(DATA,ensure_ascii=False).replace('</','<\\/'))
open('/tmp/dz/b.js','w').write(json.dumps(B))
for k,v in DATA.items():
    import collections
    print(k,sum(r['hit'] for r in v['rows']),collections.Counter(r['sk'] for r in v['rows'] if not r['hit']))
    print([ (r['o'],r['ppl']) for r in v['rows'] if 'sheet' in r['ppl']])
