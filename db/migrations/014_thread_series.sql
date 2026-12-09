-- A thread's or bead's series of one's own (SPEC §15.103): DMC's Étoile, Mill Hill's Glass Seed, or a series of
-- one's own brand. Optional: none is no series (a bead without one is listed in "Custom", as before).
alter table public.threads add column if not exists series text;
