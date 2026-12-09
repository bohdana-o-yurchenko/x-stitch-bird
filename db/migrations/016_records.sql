-- B68 016: one's own floss and beads, special stitches, presets, reader checks and the tips' state move into the
-- records (`user_items`), each a kind (core/items/items.ts) — so one sync engine carries them all. Their tables stay
-- for now (019 drops them, asked first) and their routes answer from the records, the same as before
-- (src/server/__contracts__). Idempotent: run again right after the deploy, it copies only rows written since (the
-- newer wins). The triggers of 015 stamp each copy with the user's next seq.

insert into public.user_items (user_id, kind, id, data, updated_at)
select user_id, case when kind = 'thread' then 'floss' else 'bead' end, id,
  jsonb_strip_nulls(jsonb_build_object('id', id, 'kind', kind, 'brand', brand, 'code', code, 'name', name, 'hex', hex, 'series', series)), updated_at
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
