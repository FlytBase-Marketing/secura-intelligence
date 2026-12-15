-- S-local-122 (owner, 10 Dec 2026: "in the edit events there is no way for me to change other details also like
-- website"): a person edits an edition's website, dates, city and country from the event page's Edit details.
-- (The event name uses rename_event_series, S-local-113.) The form sends every field as shown, so an empty website,
-- city or country clears it. Dates change only when a start date is given: a start date is day precision and sets the
-- status from the dates (Confirmed, or Past when over), like set_edition_dates; a Cancelled edition stays Cancelled.
-- Only a person edits (never the Auto-accept job); old and new values are audited.
create or replace function public.set_edition_info(
  p_edition_id uuid,
  p_url text default null,
  p_start date default null,
  p_end date default null,
  p_city text default null,
  p_country_code text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_url text := nullif(trim(coalesce(p_url, '')), '');
  v_cc text := nullif(upper(trim(coalesce(p_country_code, ''))), '');
begin
  perform public.require_permission('evidence.write');
  if public.is_auto_accept_user() then
    raise exception 'only a person edits an event' using errcode = '42501';
  end if;
  if v_url is not null and (v_url !~* '^https?://[^\s]+$' or length(v_url) > 2000) then
    raise exception 'the website must start with http:// or https://' using errcode = '22023', hint = 'url';
  end if;
  if v_cc is not null and v_cc !~ '^[A-Z]{2}$' then
    raise exception 'choose a country' using errcode = '22023', hint = 'country';
  end if;
  if p_start is null and p_end is not null then
    raise exception 'a start date is needed' using errcode = '22023', hint = 'start';
  end if;
  if p_end is not null and p_end < p_start then
    raise exception 'the end date is before the start date' using errcode = '22023', hint = 'end';
  end if;
  select jsonb_build_object('url', url, 'start_date', start_date, 'end_date', end_date, 'city', city, 'country_code', country_code, 'status', status)
    into v_old from public.event_edition where id = p_edition_id for update;
  if v_old is null then
    raise exception 'edition not found' using errcode = 'P0002';
  end if;
  update public.event_edition
     set url = v_url,
         city = nullif(trim(coalesce(p_city, '')), ''),
         country_code = v_cc,
         start_date = coalesce(p_start, start_date),
         end_date = case when p_start is not null then p_end else end_date end,
         date_precision = case when p_start is not null then 'day' else date_precision end,
         year = case when p_start is not null then extract(year from p_start)::smallint else year end,
         status = case
                    when p_start is null or status = 'cancelled' then status
                    when coalesce(p_end, p_start) < current_date then 'past'
                    else 'confirmed' end,
         updated_at = now()
   where id = p_edition_id
  returning jsonb_build_object('url', url, 'start_date', start_date, 'end_date', end_date, 'city', city, 'country_code', country_code, 'status', status)
    into v_new;
  if v_new is distinct from v_old then
    perform public.write_audit('event_edition', p_edition_id, 'info', v_old, v_new, 'ui', null, null);
  end if;
end;
$$;
revoke execute on function public.set_edition_info(uuid, text, date, date, text, text) from public, anon;
grant execute on function public.set_edition_info(uuid, text, date, date, text, text) to authenticated, service_role;
comment on function public.set_edition_info(uuid, text, date, date, text, text) is
  'S-local-122: a person edits an edition''s website, dates, city and country (Edit details); audited.';
