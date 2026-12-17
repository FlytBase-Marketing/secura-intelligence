-- Event › Decision becomes the level of an event (user, 17 Dec 2026): L1, L2, L3 or Skip, set apart from Priority.
-- "If I have marked Local partner anywhere it will be L2, Secura will be L1, and Skip stays Skip."
-- rename_option moves the field's option, every stored value and every open AI suggestion, and logs it.
-- Tech partner and No-go are left as they are (the app shows No-go as Skip and Tech partner as no level picked).
select rename_option('event', 'decision', 'Secura', 'L1', 'Kanchi');
select rename_option('event', 'decision', 'Local partner', 'L2', 'Kanchi');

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
