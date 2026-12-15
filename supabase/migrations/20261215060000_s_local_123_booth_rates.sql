-- S-local-123 (owner, 15 Dec 2026, event page): "booth rates which should be an inline text edit ... i will fill the
-- booth rates for whatever events i can find". The team types an edition's booth rates as free text (prices come per
-- m², per package, with or without a shell stand), edited in place on the event page's details card. Each edition has
-- its own, since rates change between years. Who set it and when are kept; every change is audited.
alter table public.event_edition
  add column booth_rates text,
  add column booth_rates_by uuid references public.app_user (id),
  add column booth_rates_at timestamptz;
alter table public.event_edition
  add constraint event_edition_booth_rates_length check (booth_rates is null or length(booth_rates) <= 500);
comment on column public.event_edition.booth_rates is
  'S-local-123: booth rates typed by a person on the event page (free text, up to 500 characters); booth_rates_by / booth_rates_at say who and when. Null = not known yet.';

create or replace function public.set_edition_booth_rates(p_edition_id uuid, p_booth_rates text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
  v_new text := nullif(trim(coalesce(p_booth_rates, '')), '');
begin
  perform public.require_permission('event.plan');
  if public.is_auto_accept_user() then
    raise exception 'only a person sets booth rates' using errcode = '42501';
  end if;
  if v_new is not null and length(v_new) > 500 then
    raise exception 'booth rates are limited to 500 characters' using errcode = '22023', hint = 'booth_rates';
  end if;
  select booth_rates into v_old from public.event_edition where id = p_edition_id for update;
  if not found then
    raise exception 'edition not found' using errcode = 'P0002';
  end if;
  if v_old is not distinct from v_new then
    return;
  end if;
  update public.event_edition
     set booth_rates = v_new,
         booth_rates_by = case when v_new is null then null else auth.uid() end,
         booth_rates_at = case when v_new is null then null else now() end,
         updated_at = now()
   where id = p_edition_id;
  perform public.write_audit('event_edition', p_edition_id, 'booth_rates', to_jsonb(v_old), to_jsonb(v_new), 'ui', null, null);
end;
$$;
revoke execute on function public.set_edition_booth_rates(uuid, text) from public, anon;
grant execute on function public.set_edition_booth_rates(uuid, text) to authenticated, service_role;
