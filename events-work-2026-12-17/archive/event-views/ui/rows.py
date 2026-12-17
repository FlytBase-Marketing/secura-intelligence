"""Pack clean.py output into slim per-event drawer rows (UI only; no scoring)."""
import json,sys
d=json.load(open(sys.argv[1]))
ORDER=['ps','secco','ent','gov','lead','integ','partner','sectech','comp','cuas']
def kind(role):
    if role in('Speaker','Keynote'): return 'spk'
    if role in('Exhibitor','Sponsor','Partner','Host','Organiser'): return 'exh'
    return 'att'
def badge(r):
    ib=r.get('ib') or {}
    if r['ver']: return ['Verified DJI dock user','ok']
    st=ib.get('st')
    if st=='Has a dock': return ['Has a dock (from your inbound)','ok']
    if st=='No dock yet': return ['No dock yet (from your inbound)','no']
    if st=='Not clear': return ['Dock status not clear (from your inbound)','q']
    return None
out={}
for k,e in d.items():
    rows=[]
    for r in sorted(e['rows'],key=lambda r:(ORDER.index(r['cat']) if r['cat'] in ORDER else 99, not(r['ver'] or (r.get('ib') or {}).get('st')=='Has a dock'),{'dock':0,'drone':1,'plan':2}.get(r['sigk'],3),r['org'].lower())):
        past=r['past']
        sk='inf' if r['evk']=='i' else (kind(past[0][1]) if past else 'att')
        ib=r.get('ib')
        det=(ib['how']+' · Inbound lead, '+ib['stage'].lower()) if ib else ('' if r['ver'] else r['sigt'])
        row={'o':r['org'],'b':r['cat']}
        if r['sub']: row['s']=r['sub']
        if r['hit']:
            row['h']=' + '.join(r['hitRole'])
            if past: row['bk']=', '.join(sorted({p[0] for p in past}))
        else:
            row['k']=sk
            if past: row['y']=past[0][0]; row['pr']=past[0][1]
        bg=badge(r)
        if bg: row['bd']=bg
        if r['people']: row['p']=r['people']
        if det: row['d']=det
        if r['src']: row['src']=r['src'][0]
        if r['link']: row['l']=r['link']
        rows.append(row)
    out[k]={'rows':rows,'lines':e['lines'],'orgs':e['orgs']}
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'))
print(len(json.dumps(out,ensure_ascii=False)))
