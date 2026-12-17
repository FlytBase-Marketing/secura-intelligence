-- Two link fields to the main app (Secura Marketing Intelligence), 17 Dec 2026. New and empty: no existing value changes.
-- Each holds the address of the record in the app, so it opens with one click and carries the app's id.
select create_field('event', 'event_series', 'Event series', 'LINK', '[]', null,
  'This event''s series in Secura Marketing Intelligence. The sync brings the app''s accounts at its editions into Attendance.');
select create_field('org', 'account', 'Account', 'LINK', '[]', null,
  'This organisation''s account in Secura Marketing Intelligence.');
create index if not exists org_account_idx on data.org (account) where account is not null;
create index if not exists event_series_idx on data.event (event_series) where event_series is not null;
