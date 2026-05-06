-- Create table to store FortiManager configurations per project/user
-- Columns:
-- id: PK
-- owner: auth.uid() owner
-- name: friendly name
-- base_url, token (nullable), username (nullable), encrypted_password (nullable), info_path
-- created_at, updated_at

create table if not exists fortimanager_configs (
  id uuid default gen_random_uuid() primary key,
  owner uuid references auth.users(id) not null,
  name text,
  base_url text not null,
  token text,
  username text,
  password text,
  info_path text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index for owner
create index if not exists idx_fortimanager_configs_owner on fortimanager_configs(owner);
