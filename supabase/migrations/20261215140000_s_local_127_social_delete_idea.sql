-- S-local-127: delete a Social Calendar idea (owner, 15 Dec 2026: "allow to delete a idea also").
-- No hard deletes (Data rules): the row is kept, marked deleted, hidden everywhere and never restored; its creatives are
-- marked deleted and the server removes their files from the private bucket (like delete_social_media, S-local-126).
-- Archive stays the reversible option: archived ideas are listed under the board with Restore.

alter table public.social_post add column deleted_at timestamptz;
alter table public.social_post
  add constraint social_post_deleted_is_archived check (deleted_at is null or archived_at is not null);

comment on column public.social_post.deleted_at is 'S-local-127: deleted by a person; hidden everywhere, cannot be restored. Its creatives are deleted from storage.';

-- Archive or restore; a deleted idea cannot be restored.
create or replace function public.archive_social_post(p_id uuid, p_archived boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_permission('social.write');
  update public.social_post
     set archived_at = case when p_archived then coalesce(archived_at, now()) else null end, updated_at = now()
   where id = p_id and deleted_at is null;
  if not found then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  perform public.write_audit('social_post', p_id, 'archived', null, to_jsonb(p_archived), 'ui', null, null);
end;
$$;

-- Delete an idea: returns the creatives' file paths (for the server to remove from storage) and its Buffer draft, if any.
create or replace function public.delete_social_post(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buffer_id text;
  v_buffer_status text;
  v_paths jsonb;
begin
  perform public.require_permission('social.write');
  update public.social_post
     set archived_at = coalesce(archived_at, now()), deleted_at = coalesce(deleted_at, now()), updated_at = now()
   where id = p_id
  returning buffer_post_id, buffer_status into v_buffer_id, v_buffer_status;
  if not found then
    raise exception 'idea not found' using errcode = 'P0002';
  end if;
  with d as (
    update public.social_post_media
       set removed_at = coalesce(removed_at, now()), deleted_at = coalesce(deleted_at, now())
     where post_id = p_id
    returning file_path
  )
  select coalesce(jsonb_agg(file_path), '[]'::jsonb) into v_paths from d;
  perform public.write_audit('social_post', p_id, 'deleted', null, jsonb_build_object('files', jsonb_array_length(v_paths)), 'ui', 'idea deleted', null);
  return jsonb_build_object('paths', v_paths, 'buffer_post_id', v_buffer_id, 'buffer_status', v_buffer_status);
end;
$$;

revoke execute on function public.delete_social_post(uuid) from public, anon;
grant execute on function public.delete_social_post(uuid) to authenticated;
