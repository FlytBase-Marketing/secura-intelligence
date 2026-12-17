-- Removes what a browser test run left behind: records named "ZZ test…" and fields named zz_test…, with their activity.
-- Only for test leftovers; real records are never hard-deleted.
begin;
select set_config('app.bypass', 'on', true);
delete from activity.suggestion where record_id in (select id from data.event where name like 'ZZ test%');
delete from activity.activity where record_id in (select id from data.event where name like 'ZZ test%');
delete from data.event where name like 'ZZ test%';
do $$ declare f record; begin
  for f in select fl.id, fl.name, o.name as object from meta.field fl join meta.object o on o.id = fl.object_id where fl.name like 'zz\_test%' loop
    delete from meta.view_field where field_id = f.id;
    delete from meta.field where id = f.id;
    execute format('alter table data.%I drop column %I', f.object, f.name);
  end loop;
end $$;
commit;
