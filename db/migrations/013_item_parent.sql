-- A thing that belongs to another of one's own things (SPEC §15.74): a project's progress, one row per day. Its parent
-- is the project's id; reading one project's rows and removing them with it go through this index.
alter table public.user_items add column if not exists parent text;
create index if not exists user_items_by_parent on public.user_items (user_id, kind, parent);
