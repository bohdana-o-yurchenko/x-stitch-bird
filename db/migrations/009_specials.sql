-- A signed-in user's own special stitches (SPEC §15.58, §15.62): one row each, the same shape as a pattern's copy
-- (`specialDefs` in the .xbird file), so a pattern's copy and the account's share an id. Gone with the account.
create table if not exists public.user_specials (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  id text not null,
  name text not null,
  w integer not null check (w between 1 and 12),
  h integer not null check (h between 1 and 12),
  lines jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
