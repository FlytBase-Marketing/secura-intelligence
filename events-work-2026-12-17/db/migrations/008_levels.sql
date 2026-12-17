-- Event › Decision becomes the level of an event (user, 17 Dec 2026): L1, L2, L3 or Skip, set apart from Priority.
-- "If I have marked Local partner anywhere it will be L2, Secura will be L1, and Skip stays Skip."
-- rename_option moves the field's option, every stored value and every open AI suggestion, and logs it.
-- Tech partner becomes L2 too (user, 17 Dec 2026). No-go is left as it is (the app shows it as Skip).
select rename_option('event', 'decision', 'Secura', 'L1', 'Kanchi');
select rename_option('event', 'decision', 'Local partner', 'L2', 'Kanchi');

-- Tech partner → L2: stored values and open suggestions, then the option leaves the field (L2 already exists).
select set_actor('SYSTEM', 'Kanchi', null, 'Option "Tech partner" merged into "L2"');
update data.event set decision = 'L2' where decision = 'Tech partner';
update activity.suggestion set proposed = to_jsonb('L2'::text)
 where object = 'event' and field = 'decision' and proposed = to_jsonb('Tech partner'::text) and status = 'open';
update meta.field f
   set options = (select jsonb_agg(o order by ord) from jsonb_array_elements(f.options) with ordinality as x(o, ord) where o ->> 'value' <> 'Tech partner')
 where f.id = (meta.field_row('event', 'decision')).id;

-- L3, after L2.
update meta.field f
   set options = (
     select jsonb_agg(o order by ord)
       from (
         select o, ord::numeric as ord from jsonb_array_elements(f.options) with ordinality as x(o, ord)
         union all
         select '{"value":"L3","color":"turquoise"}'::jsonb,
                (select ord from jsonb_array_elements(f.options) with ordinality as y(o, ord) where o ->> 'value' = 'L2') + 0.5
       ) z
   )
 where f.id = (meta.field_row('event', 'decision')).id
   and not exists (select 1 from jsonb_array_elements(f.options) o where o ->> 'value' = 'L3');

select update_field_meta('event', 'decision', '{"label": "Level", "description": "The level of this event: L1, L2, L3 or Skip, set by a person apart from Priority. With no level saved, an event that is not a priority shows Skip. AI verdicts arrive as suggestions on this field."}');
