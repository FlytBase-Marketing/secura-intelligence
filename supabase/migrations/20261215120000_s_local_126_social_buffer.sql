-- S-local-126 (owner, 15 Dec 2026: "lets keep it till draft only it will never fully post by default … use supabase
-- only for the post storage and allow deleting of creatives from the app also so supabase can be cleared up", then
-- "give post via Buffer and I'll post it myself button to track posted posts"): the Social Calendar sends a post to
-- Buffer as a DRAFT on the Secura by FlytBase LinkedIn page and never schedules or publishes it; a person posts it
-- from Buffer, or posts on LinkedIn themselves and marks it Posted. Creatives stay in our private bucket and can be
-- deleted from the app (the file is removed from storage; the row keeps the record).
--
-- Replaces decision 33's "plan only: nothing is sent" for Buffer drafts. Twin rules: src/modules/social/rules/buffer.ts.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
alter table public.social_post
  add column post_text text check (post_text is null or char_length(post_text) <= 3000),
  add column first_comment text check (first_comment is null or char_length(first_comment) <= 1250),
  add column buffer_post_id text unique,
  add column buffer_status text check (buffer_status in ('draft', 'scheduled', 'sent', 'error', 'removed')),
  add column buffer_error text check (buffer_error is null or char_length(buffer_error) <= 500),
  add column buffer_synced_at timestamptz,
  add column buffer_sent_by uuid references public.app_user (id),
  add column buffer_sent_at timestamptz,
  add column linkedin_url text check (linkedin_url is null or linkedin_url ~ '^https://([a-z0-9-]+\.)?linkedin\.com/'),
  add column posted_via text check (posted_via in ('buffer', 'self')),
  add constraint social_post_buffer_pair check ((buffer_post_id is null) = (buffer_status is null));

comment on column public.social_post.post_text is 'S-local-126: the LinkedIn post text (≤ 3,000 characters, LinkedIn''s limit).';
comment on column public.social_post.buffer_post_id is 'S-local-126: the Buffer post this was sent to as a draft. The app never schedules or publishes it.';
comment on column public.social_post.posted_via is 'S-local-126: buffer = Buffer reported it sent; self = a person posted it on LinkedIn and marked it Posted.';

alter table public.social_post_media
  add column alt_text text check (alt_text is null or char_length(alt_text) <= 1000),
  add column deleted_at timestamptz,
  add constraint social_post_media_deleted_is_removed check (deleted_at is null or removed_at is not null);

comment on column public.social_post_media.deleted_at is 'S-local-126: the file was deleted from the social_media bucket (storage cleared); the row keeps the record.';

-- ---------------------------------------------------------------------------
-- RPCs (social.write, audited)
-- ---------------------------------------------------------------------------

-- Post text and first comment, as sent (empty clears).
create or replace function public.set_social_post_copy(p_id uuid, p_post_text text, p_first_comment text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_text text := nullif(btrim(coalesce(p_post_text, '')), '');
  v_comment text := nullif(btrim(coalesce(p_first_comment, '')), '');
begin
  perform public.require_permission('social.write');
  if v_text is not null and char_length(v_text) > 3000 then
    raise exception 'post text is longer than 3,000 characters' using errcode = '22001', hint = 'post_text';
  end if;
  if v_comment is not null and char_length(v_comment) > 1250 then
    raise exception 'first comment is longer than 1,250 characters' using errcode = '22001', hint = 'first_comment';
  end if;
  select jsonb_build_object('post_text', post_text, 'first_comment', first_comment) into v_old
    from public.social_post where id = p_id and archived_at is null for update;
  if v_old is null then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  update public.social_post set post_text = v_text, first_comment = v_comment, updated_at = now() where id = p_id;
  perform public.write_audit('social_post', p_id, 'copy', v_old, jsonb_build_object('post_text', v_text, 'first_comment', v_comment), 'ui', null, null);
end;
$$;

-- Alt text of one image (Buffer requires it for every image).
create or replace function public.set_social_media_alt(p_id uuid, p_alt_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alt text := nullif(btrim(coalesce(p_alt_text, '')), '');
begin
  perform public.require_permission('social.write');
  if v_alt is not null and char_length(v_alt) > 1000 then
    raise exception 'alt text is longer than 1,000 characters' using errcode = '22001', hint = 'alt_text';
  end if;
  update public.social_post_media set alt_text = v_alt where id = p_id and removed_at is null;
  if not found then
    raise exception 'file not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('social_post_media', p_id, 'alt_text', null, to_jsonb(v_alt), 'ui', null, null);
end;
$$;

-- Delete a creative: the row is marked removed and deleted; the server then deletes the file from the bucket.
-- Returns the file path to delete.
create or replace function public.delete_social_media(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  perform public.require_permission('social.write');
  update public.social_post_media
     set removed_at = coalesce(removed_at, now()), deleted_at = coalesce(deleted_at, now())
   where id = p_id
  returning file_path into v_path;
  if v_path is null then
    raise exception 'file not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('social_post_media', p_id, 'deleted', null, to_jsonb(v_path), 'ui', 'creative deleted from storage', null);
  return v_path;
end;
$$;

-- The post was sent to Buffer as a draft (after the Buffer call succeeded).
create or replace function public.record_social_buffer_draft(p_id uuid, p_buffer_post_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  perform public.require_permission('social.write');
  if nullif(btrim(coalesce(p_buffer_post_id, '')), '') is null or char_length(p_buffer_post_id) > 64 then
    raise exception 'Buffer post id is required' using errcode = '22023', hint = 'buffer_post_id';
  end if;
  select buffer_post_id into v_old from public.social_post where id = p_id and archived_at is null for update;
  if not found then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  update public.social_post
     set buffer_post_id = p_buffer_post_id, buffer_status = 'draft', buffer_error = null,
         buffer_sent_by = (select auth.uid()), buffer_sent_at = now(), buffer_synced_at = now(), updated_at = now()
   where id = p_id;
  perform public.write_audit('social_post', p_id, 'buffer_post_id', to_jsonb(v_old), to_jsonb(p_buffer_post_id), 'ui', 'sent to Buffer as a draft', null);
end;
$$;

-- What Buffer reports for the post (Sync now by a person, or the buffer-sync job with the service role).
-- sent: the post is Posted (via Buffer) with its LinkedIn link. A person's Posted stays as it is.
create or replace function public.record_social_buffer_status(p_id uuid, p_status text, p_error text default null, p_linkedin_url text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.social_post;
  v_link text := nullif(btrim(coalesce(p_linkedin_url, '')), '');
begin
  if (select auth.uid()) is not null then
    perform public.require_permission('social.write');
  end if;
  if p_status is null or p_status not in ('draft', 'scheduled', 'sent', 'error', 'removed') then
    raise exception 'unknown Buffer status' using errcode = '22023', hint = 'buffer_status';
  end if;
  if v_link is not null and v_link !~ '^https://([a-z0-9-]+\.)?linkedin\.com/' then
    v_link := null;
  end if;
  select * into v_row from public.social_post where id = p_id for update;
  if not found or v_row.buffer_post_id is null then
    raise exception 'post was not sent to Buffer' using errcode = 'P0002';
  end if;
  update public.social_post
     set buffer_status = p_status,
         buffer_error = case when p_status = 'error' then left(nullif(btrim(coalesce(p_error, '')), ''), 500) else null end,
         buffer_synced_at = now(),
         linkedin_url = coalesce(v_link, linkedin_url),
         creative_made_at = case when p_status = 'sent' then coalesce(creative_made_at, now()) else creative_made_at end,
         posted_at = case when p_status = 'sent' then coalesce(posted_at, now()) else posted_at end,
         posted_via = case when p_status = 'sent' and posted_at is null then 'buffer' else posted_via end,
         updated_at = now()
   where id = p_id;
  if v_row.buffer_status is distinct from p_status then
    perform public.write_audit('social_post', p_id, 'buffer_status', to_jsonb(v_row.buffer_status), to_jsonb(p_status),
      case when (select auth.uid()) is null then 'job' else 'ui' end, left(p_error, 300), null);
  end if;
end;
$$;

-- "I posted it myself": the post is Posted (via self), with its LinkedIn link when given.
create or replace function public.mark_social_post_posted(p_id uuid, p_linkedin_url text default null, p_posted_on date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_link text := nullif(btrim(coalesce(p_linkedin_url, '')), '');
  v_found boolean;
begin
  perform public.require_permission('social.write');
  if v_link is not null and v_link !~ '^https://([a-z0-9-]+\.)?linkedin\.com/' then
    raise exception 'that is not a LinkedIn link' using errcode = '22023', hint = 'linkedin_url';
  end if;
  if p_posted_on is not null and p_posted_on > current_date + 1 then
    raise exception 'the posted date must be today or earlier' using errcode = '22023', hint = 'posted_on';
  end if;
  update public.social_post
     set creative_made_at = coalesce(creative_made_at, now()),
         posted_at = coalesce(p_posted_on::timestamptz, now()),
         post_date = coalesce(p_posted_on, post_date, current_date),
         posted_via = 'self',
         linkedin_url = coalesce(v_link, linkedin_url),
         updated_at = now()
   where id = p_id and archived_at is null
  returning true into v_found;
  if v_found is null then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('social_post', p_id, 'stage', null, to_jsonb('posted'::text), 'ui', 'posted on LinkedIn by a person', null);
end;
$$;

-- Undo of Posted (set_social_post_stage back to Creative made / Idea) also clears how it was posted.
create or replace function public.tg_social_post_unposted()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.posted_at is null and old.posted_at is not null then
    new.posted_via := null;
  end if;
  return new;
end;
$$;
create trigger social_post_unposted before update of posted_at on public.social_post
  for each row execute function public.tg_social_post_unposted();

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke execute on function public.set_social_post_copy(uuid, text, text) from public, anon;
revoke execute on function public.set_social_media_alt(uuid, text) from public, anon;
revoke execute on function public.delete_social_media(uuid) from public, anon;
revoke execute on function public.record_social_buffer_draft(uuid, text) from public, anon;
revoke execute on function public.record_social_buffer_status(uuid, text, text, text) from public, anon;
revoke execute on function public.mark_social_post_posted(uuid, text, date) from public, anon;
grant execute on function public.set_social_post_copy(uuid, text, text) to authenticated;
grant execute on function public.set_social_media_alt(uuid, text) to authenticated;
grant execute on function public.delete_social_media(uuid) to authenticated;
grant execute on function public.record_social_buffer_draft(uuid, text) to authenticated;
grant execute on function public.record_social_buffer_status(uuid, text, text, text) to authenticated, service_role;
grant execute on function public.mark_social_post_posted(uuid, text, date) to authenticated;
