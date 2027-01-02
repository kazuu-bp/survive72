-- add structured zero pii plan state
-- Non-destructive ALTER TABLE adding structured, Zero-PII household preparedness columns
-- with constant DEFAULTs and CHECK constraints.
-- NOTE: public.get_buddy_plan(p_token uuid) is intentionally NOT modified so share links
-- continue exposing ONLY the original 10 minimal public columns.

alter table public.household_plans
  add column water_guess integer not null default 1
    check (water_guess in (1, 2, 3)),
  add column household_profile jsonb not null default '{}'::jsonb,
  add column household_stock jsonb not null default '{}'::jsonb,
  add column scenario_id text not null default 'nankai_trough'
    check (
      scenario_id in (
        'nankai_trough',
        'cascadia_csz',
        'san_andreas_shakeout',
        'new_madrid_nmsz'
      )
    ),
  add column area_snapshot jsonb not null default '{}'::jsonb,
  add column deficit_checked jsonb not null default '{}'::jsonb,
  add column supplemental_checked jsonb not null default '{}'::jsonb,
  add column buddy_role_id text not null default 'water_and_checkin'
    check (
      buddy_role_id in (
        'water_and_checkin',
        'shelter_meetup',
        'child_and_senior_watch',
        'supply_sharing',
        'info_relay'
      )
    );
