-- The five tables 011 copied into the records (`user_items`), dropped. NOT in db/migrations yet on purpose: the migrate
-- script runs everything there, and these tables must outlive the release. Move this file into db/migrations only when
--   * v3 is deployed and 011 was re-run after the deploy (BACKLOG, prod deploy order, step 4), and
--   * there's no going back to v2.5.1 (it reads and writes these tables: after this, a rollback to it breaks).
-- Then: node scripts/db/migrate.mjs --target <host>.
--
-- It refuses (and, one transaction, changes nothing) while any old row has no copy in the records, or a copy older than
-- it — run 011 again first. Safe to run twice: a table already gone is skipped.

do $$
declare
  missing bigint := 0;
  n bigint;
begin
  if to_regclass('public.threads') is not null then
    execute $q$select count(*) from public.threads o left join public.user_items i on i.user_id = o.user_id
      and i.kind = case when o.kind = 'thread' then 'floss' else 'bead' end and i.id = o.id
      where i.id is null or i.updated_at < o.updated_at$q$ into n;
    missing := missing + n;
  end if;
  if to_regclass('public.user_specials') is not null then
    execute $q$select count(*) from public.user_specials o left join public.user_items i on i.user_id = o.user_id
      and i.kind = 'special' and i.id = o.id where i.id is null or i.updated_at < o.updated_at$q$ into n;
    missing := missing + n;
  end if;
  if to_regclass('public.user_presets') is not null then
    execute $q$select count(*) from public.user_presets o left join public.user_items i on i.user_id = o.user_id
      and i.kind = 'preset' and i.id = o.id where i.id is null or i.updated_at < o.updated_at$q$ into n;
    missing := missing + n;
  end if;
  if to_regclass('public.reader_checks') is not null then
    execute $q$select count(*) from public.reader_checks o left join public.user_items i on i.user_id = o.user_id
      and i.kind = 'check' and i.id = o.id where i.id is null or i.updated_at < o.updated_at$q$ into n;
    missing := missing + n;
  end if;
  if to_regclass('public.user_tips') is not null then
    execute $q$select count(*) from public.user_tips o left join public.user_items i on i.user_id = o.user_id
      and i.kind = 'tips' and i.id = 'tips' where i.id is null or i.updated_at < o.updated_at$q$ into n;
    missing := missing + n;
  end if;
  if missing > 0 then
    raise exception '% old rows are not in user_items yet: run 011_records.sql again first', missing;
  end if;
end;
$$;

drop table if exists public.threads;
drop table if exists public.user_specials;
drop table if exists public.user_presets;
drop table if exists public.reader_checks;
drop table if exists public.user_tips;
