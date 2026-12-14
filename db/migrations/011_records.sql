-- The records (B68), on top of v2.5.1's schema (001–010). One file for what was built as 011–018 on the way, written
-- for the data production has: nothing in `user_items` yet, the five old tables and `patterns`. Safe to run twice —
-- run again right after the deploy, it copies only what an app from before wrote to the old tables since (the newer
-- wins).

-- Who may use what (SPEC §15.68): an account's plan (absent: free), with an optional end; and features given to one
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

-- A signed-in user's own things kept as small JSON documents, one kind per list (SPEC §15.69–15.71): core/items lists
-- the kinds, cleans each document and caps how many an account keeps. Gone with the account.
create table if not exists public.user_items (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  kind text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  -- what it belongs to (SPEC §15.74): a project's progress, one row per day, has the project's id
  parent text,
  -- the record schema of the app that wrote it (core/sync/schema.ts), its revision, and the user's counter then
  v smallint not null default 0,
  rev integer not null default 0,
  seq bigint not null default 0,
  -- the change token: who made the last write
  changed_by text,
  change_id text,
  app_version text,
  -- the last few changes applied to the row, by id: a resend whose answer was lost is "already saved" even after
  -- another device wrote over it (B68 §13.1 A6)
  recent_changes text[] not null default '{}',
  -- a delete is a tombstone, so other devices learn of it by pulling (§7.6)
  deleted_at timestamptz,
  -- what a record is of (a stash entry's colour, a want's fabric): found without reading inside the documents
  ref text generated always as (data ->> 'ref') stored,
  primary key (user_id, kind, id)
);
create index if not exists user_items_by_parent on public.user_items (user_id, kind, parent);
create index if not exists user_items_by_seq on public.user_items (user_id, seq);
create index if not exists user_items_by_ref on public.user_items (user_id, ref) where ref is not null;

-- What a device needs to ask "what changed since I last looked?" (docs/b68-architecture-audit.md §6.1). One counter per
-- user: every write to `user_items` or `patterns` raises it in the write's own transaction and stamps the new value on
-- the row. The counter row's lock lines one user's writes up, so for that user seq order is commit order and a pull by
-- `seq > cursor` never skips a row (I3).
create table if not exists public.user_sync (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  seq bigint not null default 0,
  -- the newest purged tombstone's seq: a pull from below it must read everything again (§7.6)
  purged_seq bigint not null default 0
);

-- A user's devices, as their pulls name them (§7.8): a readable label for notices, and what each had not sent yet.
create table if not exists public.user_devices (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  client_id text not null,
  label text not null default '',
  last_pull_at timestamptz,
  pending integer not null default 0,
  primary key (user_id, client_id)
);

alter table public.patterns add column if not exists seq bigint not null default 0;
alter table public.patterns add column if not exists changed_by text;
alter table public.patterns add column if not exists change_id text;
alter table public.patterns add column if not exists app_version text;
alter table public.patterns add column if not exists deleted_at timestamptz;
-- the pattern's header (§15.10), derived from the document on every save: what lists, project cards and the pull
-- carry instead of it — its figures, its fabric and each key entry's uses (§19 W2). Filled for older patterns by
-- /api/admin/backfill.
alter table public.patterns add column if not exists header jsonb;
create index if not exists patterns_by_seq on public.patterns (user_id, seq);

-- The patterns there get a seq in the order they were last changed, per user (a second run finds none at 0 — the
-- triggers below stamp every write from then on), and the counter starts above them.
with numbered as (
  select p.user_id, p.id, coalesce(s.seq, 0) + row_number() over (partition by p.user_id order by p.updated_at, p.id) as n
  from public.patterns p left join public.user_sync s on s.user_id = p.user_id where p.seq = 0
)
update public.patterns p set seq = numbered.n from numbered where p.user_id = numbered.user_id and p.id = numbered.id;

insert into public.user_sync (user_id, seq)
select user_id, max(seq) from public.patterns group by user_id
on conflict (user_id) do update set seq = greatest(public.user_sync.seq, excluded.seq);

-- The next value of a user's counter, taken in the caller's transaction (its row lock orders the user's writes).
create or replace function public.next_user_seq(uid uuid) returns bigint language sql as $$
  insert into public.user_sync (user_id, seq) values (uid, 1)
  on conflict (user_id) do update set seq = public.user_sync.seq + 1
  returning seq;
$$;

-- user_items: every insert and update takes the next seq; an update is the item's next rev.
create or replace function public.stamp_user_item() returns trigger language plpgsql as $$
begin
  new.seq := public.next_user_seq(new.user_id);
  if tg_op = 'INSERT' then
    new.rev := greatest(new.rev, 1);
  else
    new.rev := old.rev + 1;
  end if;
  return new;
end;
$$;
drop trigger if exists user_items_stamp on public.user_items;
create trigger user_items_stamp before insert or update on public.user_items for each row execute function public.stamp_user_item();

-- patterns: a new seq when the pattern itself changes — its document, pictures, header, or being deleted — never for
-- the live-editing columns alone (a window's heartbeat every few seconds would flood the pull). `rev` stays the
-- patterns' own (their save protocol counts it).
create or replace function public.stamp_pattern() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT'
    or (to_jsonb(new) - array['editor', 'editor_at', 'handoff_from', 'updated_at', 'seq'])
       is distinct from (to_jsonb(old) - array['editor', 'editor_at', 'handoff_from', 'updated_at', 'seq']) then
    new.seq := public.next_user_seq(new.user_id);
  end if;
  return new;
end;
$$;
drop trigger if exists patterns_stamp on public.patterns;
create trigger patterns_stamp before insert or update on public.patterns for each row execute function public.stamp_pattern();

-- One's own floss and beads, special stitches, presets, reader checks and the tips' state move into the records, each
-- a kind (core/items/items.ts) — so one sync engine carries them all. Their tables stay for now (dropping them is asked
-- first) and their routes answer from the records, the same as before (src/server/__contracts__). The triggers above
-- stamp each copy with the user's next seq.
insert into public.user_items (user_id, kind, id, data, updated_at)
select user_id, case when kind = 'thread' then 'floss' else 'bead' end, id,
  jsonb_strip_nulls(jsonb_build_object('id', id, 'kind', kind, 'brand', brand, 'code', code, 'name', name, 'hex', hex)), updated_at
from public.threads
on conflict (user_id, kind, id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null
where excluded.updated_at > public.user_items.updated_at;

insert into public.user_items (user_id, kind, id, data, updated_at)
select user_id, 'special', id, jsonb_build_object('id', id, 'name', name, 'w', w, 'h', h, 'lines', lines), updated_at
from public.user_specials
on conflict (user_id, kind, id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null
where excluded.updated_at > public.user_items.updated_at;

insert into public.user_items (user_id, kind, id, data, updated_at)
select user_id, 'preset', id, jsonb_build_object('id', id, 'name', name, 'uses', uses), updated_at
from public.user_presets
on conflict (user_id, kind, id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null
where excluded.updated_at > public.user_items.updated_at;

insert into public.user_items (user_id, kind, id, data, updated_at)
select user_id, 'check', id, jsonb_build_object('id', id, 'kind', kind, 'app', app, 'marks', marks), updated_at
from public.reader_checks
on conflict (user_id, kind, id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null
where excluded.updated_at > public.user_items.updated_at;

insert into public.user_items (user_id, kind, id, data, updated_at)
select user_id, 'tips', 'tips', state || jsonb_build_object('id', 'tips'), updated_at
from public.user_tips
on conflict (user_id, kind, id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null
where excluded.updated_at > public.user_items.updated_at;

-- Which record uses which picture, kept as rows instead of reading inside the documents. Triggers keep the rows as
-- the records are written — by any route, old or new.
create table if not exists public.picture_uses (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  picture_id text not null,
  owner_kind text not null,
  owner_id text not null,
  primary key (user_id, picture_id, owner_kind, owner_id)
);
create index if not exists picture_uses_by_owner on public.picture_uses (user_id, owner_kind, owner_id);

-- the pictures a piece of JSON names (`img:` and its hash)
create or replace function public.picture_ids(doc text) returns setof text language sql immutable as $$
  select distinct m[1] from regexp_matches(coalesce(doc, ''), '(img:[0-9a-f]{32})', 'g') as m;
$$;

create or replace function public.pattern_picture_uses() returns trigger language plpgsql as $$
begin
  delete from public.picture_uses where user_id = new.user_id and owner_kind = 'pattern' and owner_id = new.id;
  if new.deleted_at is null then
    insert into public.picture_uses (user_id, picture_id, owner_kind, owner_id)
    select new.user_id, pid, 'pattern', new.id from public.picture_ids(coalesce(new.refs::text, '') || coalesce(new.underlay::text, '')) as pid
    on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists patterns_picture_uses on public.patterns;
create trigger patterns_picture_uses after insert or update of refs, underlay, deleted_at on public.patterns
  for each row execute function public.pattern_picture_uses();

create or replace function public.item_picture_uses() returns trigger language plpgsql as $$
begin
  if new.kind <> 'project' then
    return null;
  end if;
  delete from public.picture_uses where user_id = new.user_id and owner_kind = 'project' and owner_id = new.id;
  if new.deleted_at is null then
    insert into public.picture_uses (user_id, picture_id, owner_kind, owner_id)
    select new.user_id, pid, 'project', new.id from public.picture_ids(coalesce((new.data -> 'image')::text, '') || coalesce((new.data -> 'file' -> 'id')::text, '')) as pid
    on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists user_items_picture_uses on public.user_items;
create trigger user_items_picture_uses after insert or update on public.user_items
  for each row execute function public.item_picture_uses();

-- a row deleted outright (a tombstone purged, an account's data removed): what it used goes with it
create or replace function public.forget_picture_uses() returns trigger language plpgsql as $$
begin
  delete from public.picture_uses where user_id = old.user_id and owner_kind = tg_argv[0] and owner_id = old.id;
  return null;
end;
$$;
drop trigger if exists patterns_picture_uses_gone on public.patterns;
create trigger patterns_picture_uses_gone after delete on public.patterns for each row execute function public.forget_picture_uses('pattern');
drop trigger if exists user_items_picture_uses_gone on public.user_items;
create trigger user_items_picture_uses_gone after delete on public.user_items for each row when (old.kind = 'project') execute function public.forget_picture_uses('project');

-- the pictures the patterns there name
insert into public.picture_uses (user_id, picture_id, owner_kind, owner_id)
select p.user_id, pid, 'pattern', p.id from public.patterns p,
  lateral public.picture_ids(coalesce(p.refs::text, '') || coalesce(p.underlay::text, '')) as pid
where p.deleted_at is null
on conflict do nothing;
