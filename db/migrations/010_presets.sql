-- A signed-in user's own presets for a new pattern (SPEC §15.64): a name and what the pattern uses (its kinds of
-- stitches and materials, as core/presets cleanUses reads it). Gone with the account.
create table if not exists public.user_presets (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  id text not null,
  name text not null,
  uses jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
