# event-research: spec

Source: the user's brief of 17 Dec 2026 (events-work-2026-12-17/STATE.md) and the plan "Events database built the Twenty way". Proposed owner decision 36.

## What a person can do

1. **Lists.** Open Event research, pick a list (Events, Organisations, Attendance, Dock users, and any object added later). Each list is a table: Name fixed on the left, one column per field of the current view, 50 rows a page, search, sort by any column.
2. **Saved views.** Pick a saved view of the list (each object starts with "All <plural>"; Events also has "Priority list" = Priority is ticked).
3. **Edit in place.** Click a value to change it. Enter or leaving the box saves, Escape cancels. One editor per type: text, rich text, number, True/False tick, date, select, multi-select, link, relation (search by name), rating.
4. **Add a field.** "+ Add field" at the end of the header: name, type, options (select), target (relation), description. It becomes a real column and shows in the current view at once.
5. **Add a record** (the one primary button) and **delete** it (it leaves every list; nothing is hard-deleted).
6. **AI suggestions.** An open suggestion shows under the value it would change, marked AI: Accept writes it as the person's change; Dismiss keeps the value. Both are logged.
7. **Record page.** Every field (editable), Related records (counts that open the filtered list), Activity (every change, newest first: who, how, before → after, note).

## Rules

- The last write wins; every change is logged by the database with its source and actor.
- A person's changes are source MANUAL with their email.
- A value that does not fit its field is refused with a plain message (number, date, link, option, unique name, evidence rule on Attendance and Dock users).
- With the events database unreachable, only this section shows the error.

## Acceptance (checked 17 Dec 2026)

- Signed-in render of `/event-research` and three filtered lists: 200, no error markers.
- Browser flow on a throwaway record: add record → edit text → pick option → tick Priority → add field → value in the new column → record in Priority list → five activity lines with the actor → delete. No console errors.
- Database: `db/tests/core.sql` passes; parity with the master Sheet holds (147 / 1,078 / 1,997 / 242).
