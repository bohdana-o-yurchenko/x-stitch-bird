-- B68 018: which record uses which picture, kept as rows (`picture_uses`) instead of reading inside the documents:
-- the picture accounting matched `refs::text like '%' || id || '%'` (pictures × patterns on every upload and listing)
-- and a project's `data ->> 'image'`. Triggers keep the rows as the records are written — by any route, old or new —
-- and the backfill below fills them for what's there. Idempotent.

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

insert into public.picture_uses (user_id, picture_id, owner_kind, owner_id)
select p.user_id, pid, 'pattern', p.id from public.patterns p,
  lateral public.picture_ids(coalesce(p.refs::text, '') || coalesce(p.underlay::text, '')) as pid
where p.deleted_at is null
on conflict do nothing;

insert into public.picture_uses (user_id, picture_id, owner_kind, owner_id)
select u.user_id, pid, 'project', u.id from public.user_items u,
  lateral public.picture_ids(coalesce((u.data -> 'image')::text, '') || coalesce((u.data -> 'file' -> 'id')::text, '')) as pid
where u.kind = 'project' and u.deleted_at is null
on conflict do nothing;
