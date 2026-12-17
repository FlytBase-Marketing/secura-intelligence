import json
p='/tmp/w/events.json'
E=json.load(open(p))
by={e['n']:e for e in E}
# size: attendees, exhibitors, profile note, sources
R={
 'GSX':dict(att=16500,exh=530,sz='16,500+ registrants from 100 countries and 530+ exhibitors in 2026. 51% of attendees are end users and 27% are executive management including CSOs (organiser data). Average security budget over $1m.',
   src=['https://www.securitysales.com/news/gsx-2026-more-than-16k-registrants-100-countries/620759/','https://www.gsx.org/prospectus','https://www.gsx.org/cso-center/'],
   wn=[['Amazon','enterprise'],['Apple','enterprise'],['Google','enterprise'],['Microsoft','enterprise'],['Tesla','enterprise'],['NASA','gov'],['US Secret Service','gov'],['Boeing (CSO Center speaker)','enterprise'],['Ecolab (CSO Center)','enterprise'],['Airbnb (CSO Center speaker)','enterprise'],['Diebold Nixdorf (CSO Center speaker)','enterprise'],['Atlanta Police Department','police']]),
 'ISC West':dict(att=29000,exh=750,sz='29,000+ attendees and 750+ exhibiting brands in 2026, the largest US security show. End users are a growing share; keynote by Salesforce’s Chief Safety and Security Officer.',
   src=['https://www.securityinfowatch.com/isc-west/news/55368430/security-industry-association-sia-isc-west-2026-closes-with-expanded-sessions-new-features-and-29000-attendees'],
   wn=[['Salesforce (CSO keynote)','enterprise'],['Former US Secret Service (keynote)','gov']]),
 'IACP Annual Conference':dict(att=16000,exh=600,sz='Over 16,000 law enforcement representatives and 600+ vendors (2025, Denver), with police delegations from South America, Africa, Europe and Asia. The world’s largest police conference. Axon, Skydio, Flock Safety and Motorola are headline sponsors.',
   src=['https://www.denvergazette.com/2025/10/20/denver-hosts-worlds-largest-police-conference-as-dpd-responded-to-weekend-protest','https://www.theiacpconference.org/wrap-up/'],
   wn=[['US police chiefs and sheriffs (16,000 attendees)','police'],['International police delegations','police'],['Denver Police Department','police']]),
 'Milipol Paris':dict(att=32035,exh=1171,sz='32,035 visitors (44% from abroad), 1,171 exhibitors and 163 official delegations in 2025. Run under the French Ministry of the Interior; opened by the Interior Minister; elite units such as GIGN in the demo arena.',
   src=['https://milipol.com/en/press-area/press-releases/report-2025'],
   wn=[['French Ministry of the Interior','gov'],['163 official foreign delegations','gov'],['GIGN and French elite police units','police']]),
 'SADEX':dict(att=None,exh=100,sz='Over 100 entities exhibiting in 2025, with GACA (Saudi civil aviation) as strategic sponsor. The Saudi Civil Defense and the Special Forces for Environmental Security showed their own drones. No visitor figure published.',
   src=['https://gaca.gov.sa/News/gaca-saudi-drone-exhibition-sadx-2025-riyadh','https://www.arabnews.pk/node/2613896'],
   wn=[['GACA (General Authority of Civil Aviation)','gov'],['Saudi General Directorate of Civil Defense','police'],['Special Forces for Environmental Security','police']]),
 'Dronitaly':dict(att=2376,exh=62,sz='2,376 attendees, 62 exhibiting brands and 166 speakers in 2026 (11th edition). ENAC, Italy’s aviation authority, had its own stand; Autostrada del Brennero was platinum sponsor.',
   src=['https://www.drones-magazin.de/en/press/dronitaly-2026-exceeds-2300-visitors-establishing-itself-as-the-reference-event-for-professional-civil-drones-in-italy-2/'],
   wn=[['ENAC (Italian civil aviation authority)','gov'],['Autostrada del Brennero (platinum sponsor)','enterprise'],['RINA','enterprise']]),
 'Nordic Security Summit':dict(att=300,exh=None,sz='A single-venue summit at the Turning Torso in Malmö; no attendance figure is published, so about 300 is an estimate. Free for public safety and government, $1,499 for others. Its many speaker organisations are why it scored high.',
   src=['https://events.uasnorway.no/events/security-summit-2027'],wn=[]),
}
for n,r in R.items():
    e=by[n]
    e['att']=r['att'];e['exh']=r['exh'];e['sz']=r['sz'];e['rs']=r['src'];e['deep']=1
    for o,t in r['wn']:
        e['wn'].append([o,t,'l','','Researched 15 Dec'])
for e in E:
    if e['n'] in ('Unmanned Nordic Conference','Intersec Global','Population Protection','Web Summit Qatar','Civil Protection Research Congress','Enforce Tac','ASIS Europe','iSSUE Conference','Civil Defence Congress','SPIK (Swiss Police IT Congress)','BAPCO','Security & Policing','XPONENTIAL Europe','DRONERESPONDERS National Conference','Milipol India'):
        e['deep']=1
json.dump(E,open(p,'w'),ensure_ascii=False,separators=(',',':'))
print('ok')
