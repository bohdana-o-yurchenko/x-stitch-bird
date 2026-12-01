-- A signed-in user's own things kept as small JSON documents, one kind per list (SPEC §15.69–15.71): their own
-- fabrics, their stash, their projects. A new kind needs no new table: core/items lists the kinds, cleans each
-- document and caps how many an account keeps. Gone with the account.
create table if not exists public.user_items (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  kind text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
