# Brief: reason a verdict for each 2027 event (Kanchi's logic, 16 Dec 2026)

No scoring and no formula. Read every row of evidence for each event and reason like a sharp events lead who knows Kanchi's priorities. Kanchi will vet the result, and she is very unhappy with sloppy work, so be careful and complete.

## Context
Secura is FlytBase's drone-in-a-box security offering. From roughly 150 events, Kanchi, Nitin and Vaishali will pick about 5 to 10 that Secura attends itself. The rest get a lighter route or are dropped.

## What matters, in order
1. Leads = verified dock users. An org marked "DJI dock (green)" is the strongest lead. FlytBase customers (flytbase_customer: true) are also dock users: count them and say they are customers.
2. Grey dock users ("dock, DJI not confirmed") are secondary. They matter mostly when an event has no green dock users.
3. ICP accounts without a dock:
   - security companies with revenue of USD 500m or more (usd_500m_plus: true). Smaller security companies don't count as ICP.
   - enterprise companies whose security leaders speak or attend (type Enterprise security). This is why SJUK ranks high.
   - police and public safety (police, fire, EMS, rescue, coast guard, prisons).
   - government agencies that could plausibly run docks (gov_dock_fit "yes"). "maybe" is weak. "no" doesn't count (e.g. NATO, defence ministries, EU policy bodies).
   As a feel, not a formula: about five ICP accounts are worth one dock user.
4. Signals confirm a good event but never decide it:
   - security tech vendors (Security tech, Security industry tech partner) and drone tech (Drone industry tech and partners, DJI and dealers, Counter-drone). Both high is best. Security tech says more than drone tech, because it shows a security event.
   - drone competitors present = a PLUS signal (Kanchi, 16 Dec: "if drone competitors are present that a + signal not -"). They are there because buyers are there.
   - champions speaking: Taryn Evans (NPCC drones), Simon Bachelor (British Transport Police drones), Christiaan De Ridder (Politie Westkust). Strong signal.
5. Tech partners: Milestone Systems, Genetec or Hikvision exhibiting means Secura can join their booth (L2 participation).

## Which evidence counts
- 2027-confirmed rows count most. If a real 2027 exhibitor or speaker list is out, judge the event mostly on it. One or two 2027 rows from Kanchi's partner sheet do NOT mean the full list is out.
- Otherwise use the last edition. Older editions are weaker but show the usual crowd.
- "Inferred" rows are weaker but real evidence. Example: at ASTRID User Days, the Belgian dock zones (Politie Westkust, a FlytBase customer, CARMA Genk, Dendermonde, Brussels/Ixelles) were found and inferred. Kanchi counts that as discovered.
- "Noted, not counted": mention it, but don't lean on it.
- Thin data is not the same as no leads. If an event is big (see what / size_known / coverage) but has few rows, say it's a data gap, reason from the event description and the earlier research, and lower your confidence. Never call an event empty just because our rows are thin. Example: BALTEXPO has one row but 286 exhibitors in 2025.
- earlier_research is a first pass by another Claude, not Kanchi. Use it as input, not truth. kanchi_note and kanchi_call ARE Kanchi.

## Verdicts: pick exactly one
- **Go**: Secura attends itself. There is clear access to verified dock users and/or a strong ICP cluster, on a security or public-safety agenda, at a scale that justifies our own presence.
- **Attend with tech partner**: the audience is relevant but doesn't justify our own stand, and Milestone, Genetec or Hikvision exhibit, so we join their booth. Name the partner(s).
- **Refer to local partner**: a small or regional event (about 500 to 600 people with a few interesting names), or a national show in a local market. Name the local partner from earlier_research.local_partner when there is one.
- **Skip**: the right sort of event, but too few leads to justify any effort.
- **No-go**: the agenda doesn't fit Secura. That covers drone-only or cross-industry events (these may suit FlytBase but not Secura), military or defence shows whose buyers won't run docks, or Kanchi's hard no-gos.

Kanchi's own calls (kanchi_call) are fixed: keep her verdict and quote her reason. Her named no-gos: InCabin.Sensing Europe, World Maritime Rescue Congress, Total Defence Fair, Milipol India. Not for Secura (agenda), so No-go: XPONENTIAL Europe, SADEX. Refer to local partner: Perimeter Protection, LAAD (Oka Drones or Federico from Martin Fablet), Dronitaly, Security Canada Central and East.
Front-runners she named: NRF Protect, SJUK Leaders in Security Manchester, ISC West, Critical Communications World, The Security Event, International Security Expo, GSX, FDIC, European Police Congress. Expect Go. If the data doesn't support Go, say what the data shows and flag "front-runner: data thin" in data_gaps, but still give your honest verdict.

## Output
Write a JSON list, one object per event, every event in your input (none skipped), to the output file you were given:
{"id": <int>, "event": "<name>", "verdict": "Go|Attend with tech partner|Refer to local partner|Skip|No-go",
 "reason": "2 to 4 plain sentences that name the orgs driving the call",
 "dock_users": ["Org (DJI or grey, status year, customer if so)"],
 "icp": ["Org (type, status year)"],
 "signals": "one short line: security tech, drone tech, competitors, champions",
 "tech_partners": ["Milestone Systems", ...],
 "local_partner": "",
 "evidence_basis": "2027 list | last edition | older editions | inferred | mixed",
 "data_gaps": "",
 "confidence": "high|medium|low"}
Writing style for reason: plain English, short sentences, no em dashes, no arrows, no jargon. Name real orgs from the rows; never invent an org or a year.
