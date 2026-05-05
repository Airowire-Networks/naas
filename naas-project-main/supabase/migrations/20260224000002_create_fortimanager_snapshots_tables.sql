-- Snapshot tables for FortiManager polling

create table if not exists fortimanager_snapshots (
  id uuid default gen_random_uuid() primary key,
  owner uuid references auth.users(id) not null,
  fetched_at timestamptz not null default now(),
  raw jsonb,
  created_at timestamptz default now()
);

create table if not exists fortimanager_sites (
  id uuid default gen_random_uuid() primary key,
  snapshot_id uuid references fortimanager_snapshots(id) not null,
  site_id text,
  site_name text,
  active_isp text,
  status text,
  created_at timestamptz default now()
);

create table if not exists fortimanager_interfaces (
  id uuid default gen_random_uuid() primary key,
  site_id uuid references fortimanager_sites(id) not null,
  interface_name text,
  ip text,
  prefix text,
  gateway text,
  role text,
  status text,
  created_at timestamptz default now()
);

create table if not exists fortimanager_routes (
  id uuid default gen_random_uuid() primary key,
  site_id uuid references fortimanager_sites(id) not null,
  prefix text,
  nexthop text,
  interface text,
  proto text,
  metric int,
  created_at timestamptz default now()
);

create index if not exists idx_fmg_snapshots_owner on fortimanager_snapshots(owner);
create index if not exists idx_fmg_sites_snapshot on fortimanager_sites(snapshot_id);
create index if not exists idx_fmg_if_site on fortimanager_interfaces(site_id);
create index if not exists idx_fmg_routes_site on fortimanager_routes(site_id);
