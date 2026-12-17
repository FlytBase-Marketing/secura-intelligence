---
description: End an events session: update STATE.md, memory notes, INDEX.md, then commit
---
1. If data inputs changed this session and `./pipeline.sh` has not run since, run it. verify must show 0 fails.
2. Rewrite `STATE.md`: today's date, the numbers from the pipeline, open items (close finished ones, add new ones), recent decisions (newest first, keep 10), and the next step.
3. Add each decision made this session, dated and with who made it, to the `memory/` note it belongs to. If there's no such note, create one and add it to `memory/MEMORY.md`.
4. Give every file added, moved, superseded or archived this session its row or status in `INDEX.md`. The inbox must be empty or each file in it must be listed there.
5. Stage only this folder (`git add .` from inside it) and commit on branch `events-work` with a message like `data(events): <what changed>`. Show the user the commit and the new "Next step".
