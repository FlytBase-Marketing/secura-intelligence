import json
p='/home/user/secura-events/events.json'
E=json.load(open(p))
by={e['id']:e for e in E}
SRC='FlytBase - Leaders in Security 2027 deck (Centurian Media, Dec 2026)'
G={'SIA','Security Industry Authority','National Crime Agency','Homeland Security Group','UN Women'}
def add(eid,rows,att,pp,sz):
    e=by[eid];have={w[0] for w in e['wn']}
    for org,st,person in rows:
        if org in have: continue
        t='gov' if org in G else 'enterprise'
        e['wn'].append([org,t,st,person,'From the organiser’s deck'])
    if att: e['att']=att
    e['pp']=pp;e['sz']=sz;e['deep']=1;e['rs']=e.get('rs',[])
add(175,[
 ['Emirates Group Security','l','Ian Todd, SVP Group Security (2025 speaker)'],
 ['Mastercard','c','Mike Latza, Regional CSO EEMEA (2025 speaker); 2027 advisory panel'],
 ['GSK','c','Aaron Coppard, Global Director Risk Intelligence (2025 speaker); 2027 advisory panel'],
 ['Caterpillar','c','2027 advisory panel'],['Unilever','c','2027 advisory panel'],['SAP','c','2027 advisory panel'],
 ['Marsh','c','2027 advisory panel'],['EY','c','2027 advisory panel'],
 ['DHL Express','l','Past speaker'],['UN Women','l','Past speaker'],['Amazon','l','Past speaker'],['Shell','l','Past speaker'],
 ['Careem','l','Past speaker'],['The Boeing Company','l','Past speaker'],
],None,[.15,.7],'5th edition, invitation-only, one day. Audience: CSOs, VPs and Directors of Security, CISOs, and government and public safety officials. 2027 advisory panel: Caterpillar, Unilever, Mastercard, GSK, SAP, Marsh, EY. No headcount in the deck. Gold with panel seat £20,000, stand £10,000.')
add(176,[
 ['BBC','l','Nigel Brown, Head of Corporate Security (2026 speaker)'],
 ['National Highways','l',"Tom O'Driscoll, Head of Security Ops & Intelligence (2026 speaker)"],
 ['Security Industry Authority','l','Michelle Russell, CEO (2026 speaker)'],
 ['HSBC','l','Past speaker or attendee'],['Tesco','l','Past speaker or attendee'],['Vodafone','l','Past speaker or attendee'],
 ["St Paul's Cathedral",'l','Past speaker or attendee'],['Fortnum & Mason','l','Past speaker or attendee'],['Global Switch','l','Past speaker or attendee'],
 ['NBA','l','Past speaker or attendee'],['Homeland Security Group','l','Past speaker or attendee'],['National Crime Agency','l','Past speaker or attendee'],
 ['The British Library','l','Past speaker or attendee'],['Royal Albert Hall','l','Past speaker or attendee'],
],250,[.15,.7],'4th year, invitation-only. 250+ senior leaders in 2026: 70% director level and above, 25% executive and C-suite, 94% likely to return. Audience includes community safety, public protection and government security officials. 2026 had a session on robotics and drones. Gold with panel seat £15,000, stand £7,500.')
add(177,[
 ["McDonald's",'l','Bart Brown, VP Global CSO (2026 speaker)'],
 ['PepsiCo','l','Harold Wax, Director of Global Security (2026 speaker)'],
 ["L'Oréal",'l','Dora Cortés, Director of Security Mexico & LATAM (2026 speaker)'],
 ['Kroll','l','Michael Gips, 2026 chair'],
 ['Netflix','l','Senior leader attending'],['FedEx','l','Senior leader attending'],['Colgate-Palmolive','l','Senior leader attending'],
 ['Canada Goose','l','Senior leader attending'],['Twilio','l','Senior leader attending'],['NXP Semiconductors','l','Senior leader attending'],
],150,[.05,.8],'Invitation-only. 150+ senior decision-makers in 2026: 70% director level and above, 25% executive and C-suite, 99% would recommend. Audience: CSOs, global security directors, critical infrastructure, aviation and public sector security. Gold £20,000, stand £10,000.')
add(100,[],150,[.1,.7],'Launch edition in 2027, built on the Chicago audience. Drones and counter-UAS and critical infrastructure protection are on the agenda. Audience: CSOs, VPs of Security, critical infrastructure and public-sector security leaders. No named organisations yet; the deck lists the Chicago companies as its base. Size assumed similar to Chicago (150).')
json.dump(E,open(p,'w'),ensure_ascii=False,separators=(',',':'))
for i in (175,176,177,100): print(by[i]['n'],len(by[i]['wn']))
