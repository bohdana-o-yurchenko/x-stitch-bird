-- Every account there is gets the designing role as a row of its own (SPEC §15.79) — never stitching: that one is given
-- by hand on the admin page. Accounts made later get it when the server first sees them (server/access.ts `whoIs`):
-- neon_auth."user" is the sign-in service's, so no trigger of ours can sit on it. Safe to run twice.
insert into public.feature_grants (user_id, feature)
select id, 'design' from neon_auth."user"
on conflict (user_id, feature) do nothing;
