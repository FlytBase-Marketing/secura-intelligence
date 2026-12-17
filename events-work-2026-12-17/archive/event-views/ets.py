import json
p='/home/user/secura-events/events.json'
E=json.load(open(p))
e=next(x for x in E if x['id']==120)
P='police';G='gov'
rows=[
('National Police Chiefs’ Council (NPCC) drones programme',P,'Taryn Evans, NPCC Drones Programme lead; Chris Stagg, Pilot & Project Lead; Jim Le-Bon Olive, Operational Lead'),
('British Transport Police',P,'Simon Bachelor, Head of Drones Programme; James Morely, CTO'),
('Lancashire Constabulary',P,'Carl Drinkwater, National RPA (drone) Programme Director'),
('North Yorkshire Police',P,'Tom Joyce, Chief Drone Pilot'),
('Metropolitan Police',P,'Dan Ivey, Commander; Mark Johnson, Deputy Director of Data'),
('Greater Manchester Police',P,'Steph Parker, Assistant Chief Constable; Dan Toland, Assistant Director IT'),
('West Midlands Police',P,'Gregg Hudson, Mobility and Automation Manager'),
('Thames Valley Police and Hampshire & Isle of Wight Constabulary',P,'Clare Knibbs, Chief Superintendent, Head of Joint Contact Management'),
('South Wales Police',P,'Paul Newman, Director of Digital, Data and Technology'),
('Humberside Police',P,'Scot Dunn, Chief Digital and Innovation Officer'),
('Wiltshire Police',P,'John Derryman, Deputy Chief Officer'),
('Merseyside Police',P,'Tony Blaker, Chief of Staff DDaTCC'),
('Leicestershire Police',P,'Andrew Elliot, Interim CTO'),
('Cleveland Police',P,'Eleanor Hogg, Head of Digital Transformation'),
('Kent Police',P,'Stacey Rothwell, Eastern Region Innovation Network Director'),
('Gloucestershire Police',P,'Matthew Tite, Superintendent'),
('Dyfed-Powys Police',P,'Supt Craig Templeton'),
('Police Digital Service',P,'David Bailey'),
('Police AI (national)',P,'Lewis Lincoln Gordon, Interim Deputy Director'),
('London Fire Brigade',P,'Jonathan Smith, Commissioner; Pat Goulbourne, Assistant Commissioner'),
('National Fire Chiefs Council',P,'Gillian Fyfe, Strategic DTC Lead'),
('Humberside Fire & Rescue',P,'Matt Sutcliffe, Assistant Chief Fire Officer'),
('Northamptonshire Fire and Rescue',P,'Jim Powell, Assistant Chief Fire Officer'),
('Greater Manchester Fire and Rescue',P,'Mike Lord'),
('Merseyside Fire and Rescue',P,'Mark Rice; Paige Williams'),
('Hertfordshire, Lancashire, Surrey, Essex, Norfolk, Avon and West Yorkshire fire services',P,'Several senior officers'),
('Association of Ambulance Chief Executives',P,'Clinical support managers'),
('North West, North East, Yorkshire and Welsh ambulance services',P,'Heads of contingency planning and digital'),
('Swedish Civil Defence and Resilience Agency (MSB)',P,'Peter Arnevall, Head of Rescue Services Department'),
('Home Office, Emergency Services Mobile Communications Programme',G,'John Black, Programme Director; Tineke Cunningham, Head of Deployment'),
('Cabinet Office COBR Directorate',G,'Roger Hargreaves, Director'),
('UK Health Security Agency',G,'Dave Winspear, Regional Head of EPRR'),
('JESIP',G,'Matthew England, National Strategic Manager'),
('British Red Cross',G,'Eleanor Stack; Garth Smith, Head of Resilience Delivery'),
('NEC Birmingham',  'enterprise','Henry Havis, Director of Security'),
('Waymo','enterprise','Piet Van Os, Head of Enterprise Resilience'),
('Microsoft National Policing','enterprise','Daniel Hamilton, CTO'),
]
have={w[0] for w in e['wn']}
for o,t,who in rows:
    if o not in have: e['wn'].append([o,t,'l',who,'2026 speaker list'])
e['att']=e.get('att') or None
e['sz']='Free show at the NEC Birmingham with 177 named speakers in 2026, mostly UK police, fire, ambulance and Home Office leaders, including the NPCC drones programme, British Transport Police drones, the London Fire Brigade Commissioner and Sweden’s MSB. No attendance figure is published for this show alone.'
e['rs']=['https://www.emergencytechshow.com/2026-speakers']
e['deep']=1;e['pp']=[.8,.05]
s=next(x for x in E if x['id']==91)
s['sz']='Drone-industry show run by Digital Image. Organiser targets 250+ exhibitors, 70+ speakers and 20,000+ visitors for June 2027. 2025 had about 100 exhibitors (10,000 m²), mainly drone makers and distributors, many from China. Named government: GACA (strategic sponsor), Saudi Civil Defense, Special Forces for Environmental Security. Sponsors: newrisetechs, Wakeb; partners WUAVF and ARPAS-UK. No security companies, integrators or enterprise security heads named anywhere public.'
s['rs']=['https://sadex-sa.com/','https://gaca.gov.sa/News/gaca-saudi-drone-exhibition-sadx-2025-riyadh','https://www.arabnews.pk/node/2613896']
s['att']=None
json.dump(E,open(p,'w'),ensure_ascii=False,separators=(',',':'))
print(len(e['wn']))
