# Module: social

**Purpose:** the Social Calendar (owner decisions 33 and 34, S-local-124 and 126): plan social posts by content pillar, see which post goes out on which day, keep the creative with the post, and send a post to Buffer **as a draft** on the Secura by FlytBase LinkedIn page. The app never schedules or publishes; a person posts from Buffer or LinkedIn. Not research data: nothing here is a fact, claim or evidence, and the search index and AI never read it.

**Tables owned:** `social_pillar`, `social_post`, `social_post_media`; private storage bucket `social_media` (path `<post_id>/<uuid>.<ext>`). Migration `20261215100000_s_local_124_social_calendar.sql`. Permission `social.write` (member, approver, admin); RLS read with it, no direct writes, nothing for anon.

**RPCs** (security definer, `require_permission('social.write')`, audited): `create_social_pillar`, `update_social_pillar` (null = unchanged; archive keeps the posts), `create_social_post`, `update_social_post` (every field as sent), `set_social_post_stage` (idea | creative_made | posted; Posted with no date takes today; Idea clears both stamps), `pick_up_social_post` (only while nobody owns it), `archive_social_post`, `attach_social_media` (path must start with the post id), `remove_social_media` (marks removed; the file stays). S-local-126: `set_social_post_copy` (post text ≤ 3,000, first comment ≤ 1,250), `set_social_media_alt`, `delete_social_media` (marks removed + deleted, returns the path; the server then deletes the file from the bucket), `record_social_buffer_draft`, `record_social_buffer_status` (also the service role; sent → Posted via Buffer), `mark_social_post_posted` ("I posted it myself", LinkedIn links only). No hard deletes of rows.

**Allowed imports:** `@/shared/*`, `@/modules/admin/server` (`listAppUsers` for owner names). Others use `@/modules/social` (client-safe rules and vocab) or `@/modules/social/server` (`SocialCalendarPanel`, `getSocialBoard`).

**Rules** (pure, tested):
- `rules/vocab.ts`: stages, channels and pillar colours; must match the DB CHECK lists.
- `rules/stage.ts`: `stageOf` (Posted if posted_at, else Creative made if creative_made_at, else Idea; mirrors the SQL), `stageAfterTick`, `asksForSchedule` (ticking Creative made with no date opens Schedule post).
- `rules/calendar.ts`: `monthGrid` (Monday weeks), `onCalendar` (**only once the creative is made** and with a date, owner 15 Dec 2026), sorted by time, no time last; `parseMonth` reads `?month=YYYY-MM`.
- `rules/board.ts`: one column per active pillar; open ideas soonest date first, undated last; Posted newest first.
- `rules/media.ts`: images (JPEG, PNG, GIF, WebP, HEIC) and video (MP4, MOV, WebM) recognised from the first bytes, never the name.

**Buffer (S-local-126):** `server/buffer.ts` (GraphQL `https://api.buffer.com`, uploads `https://uploads.buffer.com/uploads`): `bufferTarget` (the Secura by FlytBase LinkedIn channel, or `BUFFER_LINKEDIN_CHANNEL_ID`; anything else refused), `saveBufferDraft` (uploads the creatives from our bucket, `createPost`/`editPost` with `saveToDraft: true`; refuses a post that is no longer a draft), `bufferPostStatus`. `server/buffer-sync.ts` + `/api/jobs/buffer-sync` (job `buffer_sync`, read only; nothing runs it automatically). Rules: `rules/buffer.ts` (`ACTIVE_CHANNELS` = LinkedIn, `bufferBlockers`, `dueAtUtc` in Asia/Kolkata, `mapBufferStatus`).

**Uploads:** the browser asks `socialUploadLinkAction` for a one-time signed upload link and PUTs the file straight to the bucket (hosted functions cap request bodies at a few MB, too small for video). `attachSocialMediaAction` then checks the stored object's size (≤ 100 MB) and first bytes before `attach_social_media`. Thumbnails use signed links valid for one hour.

**Screen:** `/social` (sidebar **Social**, heading **Social Calendar**): calendar (Today, previous / next month in the URL, pillar colour key, three posts a day then "+N more"), then **Ideas by content pillar** (Add pillar; per column Add idea on top, cards with title, notes, creative thumbnails, Date, Time, Channels as logos, Owner or Pick up, Creative made and Posted ticks with dashed circles, Posted folded at the bottom with Undo). Dialogs: Edit idea, Schedule post, Add / Edit pillar. Words: `SOCIAL_WORDS` in `src/shared/ui/words.ts`. Channel logos: Simple Icons path data in `rules/channel-paths.ts`, colours `--channel-*` in tokens.

**Verify:** `npx vitest run src/modules/social`; DB: `RUN_DB_TESTS=1 npx vitest run tests/db/s-local-124-social.test.ts tests/db/s-local-126-social-buffer.test.ts`.
