---
name: Dock users at events (key priority input)
description: Where the dock-user-to-event mapping lives; Kanchi's main input for event priority
---
- Kanchi (16 Dec): which dock users attend an event is THE key input for deciding the priority order. Keep it safe and always use it. She wants everything from inbound and from Secura Intelligence's dock list; ask her when unsure.
- Sources (dockmap.py REG, in this order):
  1. Secura Intelligence LIVE "With a dock" list: sweep/si-docks-2026-12-16.json, 101 accounts. Re-read it from the app (secura-intelligence.vercel.app/accounts, in Chrome) when refreshing.
  2. Dock users Kanchi named (16 Dec):
     - Network Rail (DJI, dronewatch.eu).
     - Greater Manchester Fire and Rescue: DJI, she confirmed.
     - 32 UK police forces and national bodies she called verified DJI dock users ("its dji only"), from coptrz.com/drone-as-first-responder-for-public-safety. NPCC and Norfolk were already green as FlytBase customers.
     - That COPTRZ page names only 7 as using docks: Norfolk, Met, Cleveland, Merseyside, GMP, West Midlands and Lancashire Fire. It says COPTRZ "works with" the rest, and the label says which applies.
     - Spanish Ministry of Interior is DJI (Kanchi). Source: shop.coptrz.com/blogs/news/dji-dock-3-police-san-fermin-spain, where its National Police used DJI Dock 3 at San Fermín 2026. It shows at Counter UAS HSE 2025 and Nordic Security Summit 2027. Its SIRDEE row is merged in through org-facts same_as. Master Sheet rev 166.
     - Royal Thai Police and Sharjah Police: grey until she confirms DJI.
     - Canada (16 Dec ~17:15Z): RCMP, OPP, Toronto Police Service, York Regional Police, Toronto Fire Services, Hamilton Fire Department, St. Clair Township Fire Department. Source: Remote Robotic (ex RMUS Canada, a reseller) logo strips on /public-safety/policing and /public-safety/fire-rescue. York wasn't on any page I checked. No brand per agency (the reseller sells DJI Dock 3 and BRINC), so they're grey until she says DJI. Durham Regional Police is already DJI Dock 3 (SI). Asked the research thread for a sweep into extra/canada-docks.json. Master rev 213.
     - A Kanchi DJI entry overrides a weaker non-DJI entry from an earlier source (Hampshire and Cheshire SI docks).
  3. Older SI export sweep/account-segments.json (75 dock signals).
  4. Inbound "Has a dock" (24 leads, sweep/inbound-dock-status.json).
  5. Won FlytBase customers plus her verified dock SSPs (Securiton, Titan, LUGN, Groupe Protec, Ambos, MSS, Trigion, Morgan Protection, GardaWorld, Prosegur).
- Network Rail sweep (research thread): extra/network-rail.json has DroneX 2026 and ISE 2025 and 2024. Its ETS 2027 press-release mention is Noted, not counted.
- Mapping is to EXISTING events only (Kanchi: don't add new events). e.dk in events.json, plus sweep/dock-map.json (every account, now with brand, dji, evidence and aliases at the end). Script: event-views/dockmap.py, which is idempotent. Back up events.json before each run (verdicts/events.before-*.json).
- From 16 Dec ~15:45Z, build_master also uses dock-map.json, so an org's dock shows at EVERY event in the master, not only events.json rows. The Dock users tab is built from the master's rows: one row per org × event, then the accounts with "No listed event found".
  - After this: 54 green orgs, 138 DJI rows, Dock users tab 343 rows, master Sheet rev 153.
- Green rule (Kanchi, 16 Dec): green = any org with evidence of running a DJI dock, from any source. Another brand (Skydio, BRINC, Airobotics, Skeyetech, DBOX) or no named brand = grey "DJI not confirmed". Orlando = Skydio, St Charles = BRINC, Denver = Skydio. Dubai Police = DJI Dock 4 (SI).
- Airbus (Kanchi, 16 Dec) is enterprise security with a verified dock; a data point (org-facts.json), not a rule.
- e.dk = [row, account, source, label, status, evidence, brand, dji_green]. Brand overrides are in dockmap.py BRAND_OVR. New fields only go at the end. The new-dash build.py and page.py take green from dk[7] alone.
