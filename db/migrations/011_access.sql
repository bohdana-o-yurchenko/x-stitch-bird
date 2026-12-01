-- Who may use what (SPEC §15.68). An account's plan (absent: free), with an optional end; and features given to one
-- person by hand (a tester), each with an optional end. Set from the admin page; gone with the account.
create table if not exists public.account_plans (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  plan text not null check (plan in ('free', 'pro')),
  until timestamptz,
  note text not null default '',
  updated_at timestamptz not null default now()
);
create table if not exists public.feature_grants (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  feature text not null,
  until timestamptz,
  note text not null default '',
  granted_at timestamptz not null default now(),
  primary key (user_id, feature)
);
