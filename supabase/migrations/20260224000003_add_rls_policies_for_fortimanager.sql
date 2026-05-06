-- Enable RLS and add policies for FortiManager tables

-- Enable RLS on config and snapshot tables
alter table if exists fortimanager_configs enable row level security;
alter table if exists fortimanager_snapshots enable row level security;
alter table if exists fortimanager_sites enable row level security;
alter table if exists fortimanager_interfaces enable row level security;
alter table if exists fortimanager_routes enable row level security;

-- Function to get current auth uid (works in Supabase Postgres)
-- We assume auth.uid() is available in policy expressions.


-- Drop policies if they exist (optional, for idempotency)
drop policy if exists "configs_owner_manage" on fortimanager_configs;

create policy "configs_owner_manage" on fortimanager_configs
  for all
  using (auth.uid() = owner)
  with check (auth.uid() = owner);


drop policy if exists "snapshots_owner_select" on fortimanager_snapshots;
drop policy if exists "snapshots_owner_insert" on fortimanager_snapshots;
drop policy if exists "sites_owner_access" on fortimanager_sites;
drop policy if exists "interfaces_owner_access" on fortimanager_interfaces;
drop policy if exists "routes_owner_access" on fortimanager_routes;

create policy "snapshots_owner_select" on fortimanager_snapshots
  for select
  using (auth.uid() = owner);

create policy "snapshots_owner_insert" on fortimanager_snapshots
  for insert
  with check (auth.uid() = owner);

create policy "sites_owner_access" on fortimanager_sites
  for all
  using (exists (select 1 from fortimanager_snapshots s where s.id = fortimanager_sites.snapshot_id and s.owner = auth.uid()))
  with check (exists (select 1 from fortimanager_snapshots s where s.id = fortimanager_sites.snapshot_id and s.owner = auth.uid()));

create policy "interfaces_owner_access" on fortimanager_interfaces
  for all
  using (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_interfaces.site_id and s.owner = auth.uid()))
  with check (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_interfaces.site_id and s.owner = auth.uid()));

create policy "routes_owner_access" on fortimanager_routes
  for all
  using (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_routes.site_id and s.owner = auth.uid()))
  with check (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_routes.site_id and s.owner = auth.uid()));

-- Optional: ensure inserts set owner via client policy (insert allowed only when owner=auth.uid())
