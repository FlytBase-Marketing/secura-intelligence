<!-- Built into the app 17 Dec 2026: src/modules/event-research (rules/geography.ts, ui/year-by-geography.tsx), /event-research?tab=geo.
     The prototype HTML (year-by-geography.html) is not in git: its sample data names CRM partners.
     Where the app differs from this spec, on purpose:
     - §3: Priority and level stay independent, as everywhere in Event research (owner, 17 Dec 2026): switching Priority
       never resets the level, and every event can be set to L1, L2, L3 or Skip. A not-priority event with no level shows Skip.
     - §3 mapping: the database has levels (migration 006: Secura → L1, Local partner and Tech partner → L2), so no mapping.
     - §1 "Refer to": the events database's organisations of type Regional partner, by their country.
     - Colours are the kit tokens (mapping at the top of the Year by geography block in ui/event-views.module.css). -->

# Year by geography: logic rules

This is the spec behind `year-by-geography.html`, written for the PR. The HTML file is a working prototype you can open straight in a browser. Its view logic is the `Component` class inside it: the state, `renderVals()`, `fitPills()`, and the handlers. Port that logic to the app's framework. The tiny template renderer in the file only stands in for the framework and doesn't need to be ported.

The data embedded in the file is a sample snapshot. The app must build the same shape from a live Supabase query (section 1).

## 1. Data

Source: the Supabase project `secura-events-work`, schema `data`. Skip any row where `deleted_at` is set.

**Event item** (one per `data.event`):

| Field | From | Rule |
|---|---|---|
| `id` | `event.id` | |
| `n` | `event.name` | |
| `d` | `event.dates_2027` | This is the text shown on the card. |
| `m`, `day` | `event.start_date` | `m` is the month (1 to 12) and `day` is the day of the month. Set both to 0 when there is no start date; the event then goes in the **No date** column. |
| `city` | `event.place` | Take the part before the country. |
| `co` | `event.country` | This is an ISO-2 code. Show the full country name. |
| `r` | `event.region` | Europe, North America, Middle East, Asia Pacific, Latin America or Africa. |
| `pr` | `event.priority` | True or false. Only a person sets it. |
| `lv` | `event.decision` | Use the mapping in section 3 until the database has levels. |
| `gn` | attendance + org | The names of the DJI dock users seen at the event (see below). |
| `ng` | | The length of `gn`. |
| `p27` | attendance + org | The names of the Secura partners confirmed for the 2027 edition (see below). |

```sql
-- DJI dock users seen at each event (any edition). Buyer types only.
select a.event, o.name
from data.attendance a join data.org o on o.id = a.org
where a.deleted_at is null and o.deleted_at is null
  and o.dji_dock = 'Yes'
  and o.type in ('Police & public safety','Security company','Enterprise security','Government')
  and a.status in ('Confirmed 2027','Last edition','Older edition','Inferred');   -- not 'Noted, not counted' or 'Needs check'

-- Secura partners going to the 2027 edition
select a.event, o.name
from data.attendance a join data.org o on o.id = a.org
where a.deleted_at is null and o.deleted_at is null
  and o.type in ('Security industry tech partner','Drone industry tech partner','Regional partner')
  and a.status = 'Confirmed 2027';
```

**Local partners per country** (`lp`, shown in the "Refer to" list) is a map from country name to partner names. In the prototype it comes from the CRM's active partners, grouped by country, and the names are stand-ins. Point it at the real partner list when there is one.

**Green** means any evidence of a DJI dock. An org whose dock brand is other or unknown is "DJI not confirmed", so it is not in `gn`.

## 2. Layout and order

- **Countries:** show only countries that have at least one event left after the filters are applied. When nothing matches, show "No events match".
- **Regions:** they come in a fixed order: Europe, North America, Middle East, Asia Pacific, Latin America, Africa. Any other region goes last.
- **Countries within a region:** sort by the number of distinct DJI dock users across that country's events, most first. Break ties by the number of events.
- **Columns:** country (250px), then Jan to Dec, then No date (96px).
- **Inside a month cell:** sort events by day.
- **Viewport:** the table scrolls inside its own viewport (max height 1600px). The month header stays pinned at the top, and each region header stays pinned just under it.
- **Country cell:** it shows:
  - the country name
  - an "N dock" badge with the count of distinct DJI dock users (hidden when that count is 0)
  - the dock-user pills
  - "Refer to" with the local partners as a comma list ("No local partner yet" when there are none)
- **No text summaries:** there is no per-country summary text and no "Dock users seen" text.

## 3. Priority and how we go

Every event is **Priority** or **Not priority**. There is no default Go or No-go.

| | How we go options | Default |
|---|---|---|
| Priority | Not decided, L1, L2, L3 | Not decided |
| Not priority | Skip, L2, L3 | Skip |

- **L1:** Secura exhibits.
- **L2:** Secura is on a partner's booth.
- **L3:** a partner that is attending takes our material.

**Switching** between Priority and Not priority resets the level to the default for the new state. A Not priority event can still be set to L2 or L3.

**Editing:** click an event card to open the editor bar, which sits inside the table frame under the region bar. It shows:
- the event name, dates, place and DJI dock count
- a Priority / Not priority switch
- the "How we go" buttons
- a one-line description of the chosen level
- a close button (×)

Clicking the same card again also closes it.

**Not saved yet:** the prototype doesn't save changes. In the app, save them through `update_record` as the person, never as an agent. Only a person sets Priority.

**Open question for the database:** `decision` has only Secura, Tech partner, Local partner, Skip and No-go. Until L1/L2/L3 exist, the prototype reads Secura as L1, Tech partner as L2 and Local partner as L3. Skip, No-go and empty mean no level.

## 4. Event card

- **Top line:** the dates on the left (or "Date TBC") and the level tag on the right: L1, L2 or L3. "TBD" shows when the event is Priority but its level is Not decided. A Not priority event set to Skip has no tag.
- **Name:** up to 3 lines.
- **Dock line:** "● N DJI dock", shown only when N is more than 0.
- **Partner pills:** the 2027 partners (`p27`).
- **Looks:**

| State | Look |
|---|---|
| Priority | lime `#A3E635` fill |
| Not priority with L2 or L3 | white with a 1px `#1B2A20` border |
| Not priority, skip | `#FAFAF6` with a dashed `#C9C8BC` border and muted text |
| Selected | a 2px `#0E1A13` ring |
| Hover | lifts 1px and gets a soft shadow |

- **Tooltip:** the full name, date, place, status, DJI dock count and the 2027 partners.

## 5. Filters

- **Dock-user pills:** click one or more. An event stays when its `gn` contains *any* selected name (OR). Selected pills sort first and are drawn filled dark. A "Showing events of N dock users ×" button clears the selection.
- **Priority only:** keeps only the events with `pr` true.
- **Both together:** the two filters combine with AND.

## 6. Pill rule (3 lines, then +N)

- **The limit:** every pill list (dock users in a country, partners on a card) shows only the pills that fit in **3 lines**. Then comes a dark "+N" pill.
- **Expanding:** clicking +N shows the whole list with a "Show less" pill, and that state is kept per list.
- **How the fit is worked out:** the prototype estimates each pill's width as `chars × font × 0.52 + 2 × padding + 2`, with a 4px gap. It packs the pills into rows of the available width and drops pills until the "+N" pill also fits within 3 rows (`fitPills`).
  - Dock-user pills: width 222px, font 12px, padding 8px.
  - Card partner pills: width 92px, font 10.5px, padding 6px.
- **In the app:** measuring the real widths (for example with a ResizeObserver) is better if the framework makes it easy.

## 7. Region bar

- **Where it sits:** a dark bar directly above the table, inside the same frame. It lists each region that has events, with its event count.
- **Clicking a region:** highlights it in lime and scrolls the table viewport (not the page) so that region's header sits right under the month header. The scroll target is the region anchor's `offsetTop` minus 34px, the height of the month header.

## 8. Design tokens (Secura)

- **Fonts:** Instrument Sans for text (500 for headings), and JetBrains Mono, uppercase with .06–.08em spacing, for labels and tags.
- **Colours:**

| Use | Colour |
|---|---|
| Ground | `#F5F4EE` with a 56px grid of `#E6E4DA` |
| Ink | `#0E1A13` |
| Forest | `#1B2A20` |
| Lime | `#A3E635` |
| Lime highlight | `#DDF5B0` / `#F1FADF` |
| Muted | `#5B665E` |
| Lines | `#C9C8BC` / `#E6E4DA` |

- **Frame:** a 1px `#1B2A20` border with a `6px 6px 0 rgba(27,42,32,.08)` shadow.

## 9. Not in scope

- no scores
- no keynote or speaking advice
- no contact details
