-- B68 step 015: what a device needs to ask "what changed since I last looked?" (docs/b68-architecture-audit.md §6.1).
--
-- One counter per user (`user_sync.seq`): every write to `user_items` or `patterns` raises it in the write's own
-- transaction and stamps the new value on the row. The counter row's lock lines one user's writes up, so for that user
-- seq order is commit order and a pull by `seq > cursor` never skips a row (I3). A delete becomes a tombstone
-- (`deleted_at`), so other devices learn of it by pulling. The change token (`changed_by`, `change_id`,
-- `app_version`) says who made the last write. Additive: the routes of before keep working; the triggers stamp their
-- writes too. Safe to run twice.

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

alter table public.user_items add column if not exists v smallint not null default 0;
alter table public.user_items add column if not exists rev integer not null default 0;
alter table public.user_items add column if not exists seq bigint not null default 0;
alter table public.user_items add column if not exists changed_by text;
alter table public.user_items add column if not exists change_id text;
alter table public.user_items add column if not exists app_version text;
-- the last few changes applied to the row, by id: a resend whose answer was lost is "already saved" even after
-- another device wrote over it (§13.1 A6)
alter table public.user_items add column if not exists recent_changes text[] not null default '{}';
alter table public.user_items add column if not exists deleted_at timestamptz;
-- what a record is of (a stash entry's colour, a want's fabric): found without reading inside the documents
alter table public.user_items add column if not exists ref text generated always as (data ->> 'ref') stored;
create index if not exists user_items_by_seq on public.user_items (user_id, seq);
create index if not exists user_items_by_ref on public.user_items (user_id, ref) where ref is not null;

alter table public.patterns add column if not exists seq bigint not null default 0;
alter table public.patterns add column if not exists changed_by text;
alter table public.patterns add column if not exists change_id text;
alter table public.patterns add column if not exists app_version text;
alter table public.patterns add column if not exists deleted_at timestamptz;
-- the pattern's header (§15.10), derived from the document on every save: what lists, project cards and the pull
-- carry instead of it — its figures, its fabric and each key entry's uses (§19 W2)
alter table public.patterns add column if not exists header jsonb;
create index if not exists patterns_by_seq on public.patterns (user_id, seq);

-- Backfill, once: rows from before get a seq in the order they were last changed, per user (a second run finds none
-- at 0 — the triggers below stamp every write from then on), and records their first rev.
with numbered as (
  select user_id, kind, id, row_number() over (partition by user_id order by updated_at, kind, id) as n
  from public.user_items where seq = 0
)
update public.user_items u set seq = numbered.n, rev = greatest(u.rev, 1)
from numbered where u.user_id = numbered.user_id and u.kind = numbered.kind and u.id = numbered.id;

with top as (select user_id, max(seq) as seq from public.user_items group by user_id),
numbered as (
  select p.user_id, p.id, coalesce(top.seq, 0) + row_number() over (partition by p.user_id order by p.updated_at, p.id) as n
  from public.patterns p left join top on top.user_id = p.user_id where p.seq = 0
)
update public.patterns p set seq = numbered.n from numbered where p.user_id = numbered.user_id and p.id = numbered.id;

insert into public.user_sync (user_id, seq)
select user_id, max(seq) from (
  select user_id, seq from public.user_items union all select user_id, seq from public.patterns
) s group by user_id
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
