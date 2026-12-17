# Usage: python3 add.py '<json object or list>'  -> upserts by org into org-revenue.json
import json,sys,os
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','org-revenue.json')
D=json.load(open(p)) if os.path.exists(p) else {"about":"Annual revenue of each org typed Security company (Kanchi, 16 Dec 2026). Facts only, as published. status: reported (company or filing), stated (company's own rounded figure, e.g. 'over $20bn'), parent-only (only a parent figure is published), not published. Never estimated by us.","orgs":[]}
new=json.loads(sys.argv[1]); new=new if isinstance(new,list) else [new]
for n in new:
    D['orgs']=[o for o in D['orgs'] if o['org']!=n['org']]+[n]
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
print(len(D['orgs']),'orgs stored')
