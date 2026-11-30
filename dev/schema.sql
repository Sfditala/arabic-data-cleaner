-- Table for arabic-data-cleaner. Run once in Supabase → SQL Editor.
-- One row per approved cleaning plan ("recipe"), looked up by the client's name.
create table if not exists cleaning_recipes (
  id              bigserial primary key,
  client          text not null,
  version         int  not null default 1,
  status          text not null default 'draft' check (status in ('draft','approved','replaced')),
  plan            jsonb not null,               -- the checked plan: steps, mappings, values kept as is
  columns         text[] not null default '{}', -- the columns of the first file: a new one is reported, not touched
  quality_before  numeric(5,2),
  quality_after   numeric(5,2),
  runs            int  not null default 0,
  last_run_at     timestamptz,
  created_at      timestamptz not null default now(),
  approved_at     timestamptz
);
create index if not exists cleaning_recipes_client on cleaning_recipes (client, status);

-- Only the workflow (service_role key) reads and writes.
alter table cleaning_recipes enable row level security;
revoke all on cleaning_recipes from anon, authenticated;
grant select, insert, update, delete on cleaning_recipes to service_role;
grant usage, select on all sequences in schema public to service_role;
