-- Industry on Event, set by a person (the user, 17 Dec 2026). Empty = worked out from who attends (Kanchi's Venn rule,
-- in the app's rules/groups.ts). Set = the person's call wins on the Security vs drone view.
select create_field('event', 'industry', 'Industry', 'SELECT',
  '[{"value":"Security","color":"gray"},{"value":"Both","color":"green"},{"value":"Drone","color":"yellow"}]', null,
  'Set by a person to place this event in Security, Both or Drone. Empty = worked out from the organisations attending. Agents propose it with suggest(), they do not set it.',
  'people');
update public.start_here set what = what || ' Event › Industry is a person''s call: propose it with suggest(), never set it.' where step = 9 and what not like '%Industry%';
