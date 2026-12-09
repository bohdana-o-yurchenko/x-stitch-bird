-- B68 017: prices, one record per key — a floss brand's skein, a bead series' pack, a fabric cut, the currency —
-- instead of one record for all (two devices changing two prices no longer collide, §4.3). The one record is split
-- here and left as a tombstone; an app from before that writes it again is split by the server (server/items.ts).
-- Idempotent: once split, there is nothing left to split.

insert into public.user_items (user_id, kind, id, data, updated_at)
select user_id, 'price', 'price:currency', jsonb_build_object('id', 'price:currency', 'currency', data ->> 'currency'), updated_at
from public.user_items where kind = 'price' and id = 'prices' and deleted_at is null
on conflict (user_id, kind, id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null
where excluded.updated_at > public.user_items.updated_at;

insert into public.user_items (user_id, kind, id, data, updated_at)
select u.user_id, 'price', 'price:' || t.name || ':' || e.key,
  jsonb_build_object('id', 'price:' || t.name || ':' || e.key, 'table', t.name, 'key', e.key, 'value', e.value), u.updated_at
from public.user_items u
cross join (values ('floss'), ('beads'), ('fabric')) as t(name)
cross join lateral jsonb_each(coalesce(u.data -> t.name, '{}'::jsonb)) as e
where u.kind = 'price' and u.id = 'prices' and u.deleted_at is null
on conflict (user_id, kind, id) do update set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null
where excluded.updated_at > public.user_items.updated_at;

update public.user_items set deleted_at = now(), updated_at = now() where kind = 'price' and id = 'prices' and deleted_at is null;
