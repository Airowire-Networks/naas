-- Trigger to auto-set owner using auth.uid() when inserting records
-- and tighten RLS policies for fortimanager_* tables

-- Create helper trigger function
create or replace function fmg_set_owner() returns trigger as $$
begin
  if new.owner is null then
    new.owner := auth.uid();
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- Attach trigger to configs and snapshots to ensure owner is set when client inserts
drop trigger if exists trg_set_owner_on_configs on fortimanager_configs;
create trigger trg_set_owner_on_configs
  before insert on fortimanager_configs
  for each row
  execute function fmg_set_owner();

drop trigger if exists trg_set_owner_on_snapshots on fortimanager_snapshots;
create trigger trg_set_owner_on_snapshots
  before insert on fortimanager_snapshots
  for each row
  execute function fmg_set_owner();

-- Tighten policies: ensure inserts/updates/deletes/selects only allowed to owners


drop policy if exists "configs_owner_select" on fortimanager_configs;
drop policy if exists "configs_owner_insert" on fortimanager_configs;
drop policy if exists "configs_owner_update" on fortimanager_configs;
drop policy if exists "configs_owner_delete" on fortimanager_configs;

create policy "configs_owner_select" on fortimanager_configs
  for select
  using (auth.uid() = owner);

create policy "configs_owner_insert" on fortimanager_configs
  for insert
  with check (auth.uid() = owner);

create policy "configs_owner_update" on fortimanager_configs
  for update
  using (auth.uid() = owner)
  with check (auth.uid() = owner);

create policy "configs_owner_delete" on fortimanager_configs
  for delete
  using (auth.uid() = owner);


drop policy if exists "snapshots_owner_select" on fortimanager_snapshots;
drop policy if exists "snapshots_owner_insert" on fortimanager_snapshots;
drop policy if exists "snapshots_owner_delete" on fortimanager_snapshots;
drop policy if exists "snapshots_owner_update" on fortimanager_snapshots;

create policy "snapshots_owner_select" on fortimanager_snapshots
  for select
  using (auth.uid() = owner);

create policy "snapshots_owner_insert" on fortimanager_snapshots
  for insert
  with check (auth.uid() = owner);

create policy "snapshots_owner_delete" on fortimanager_snapshots
  for delete
  using (auth.uid() = owner);

create policy "snapshots_owner_update" on fortimanager_snapshots
  for update
  using (auth.uid() = owner)
  with check (auth.uid() = owner);


drop policy if exists "sites_owner_select" on fortimanager_sites;
drop policy if exists "sites_owner_insert" on fortimanager_sites;
drop policy if exists "sites_owner_update" on fortimanager_sites;
drop policy if exists "sites_owner_delete" on fortimanager_sites;

create policy "sites_owner_select" on fortimanager_sites
  for select
  using (exists (select 1 from fortimanager_snapshots s where s.id = fortimanager_sites.snapshot_id and s.owner = auth.uid()));

create policy "sites_owner_insert" on fortimanager_sites
  for insert
  with check (exists (select 1 from fortimanager_snapshots s where s.id = fortimanager_sites.snapshot_id and s.owner = auth.uid()));

create policy "sites_owner_update" on fortimanager_sites
  for update
  using (exists (select 1 from fortimanager_snapshots s where s.id = fortimanager_sites.snapshot_id and s.owner = auth.uid()))
  with check (exists (select 1 from fortimanager_snapshots s where s.id = fortimanager_sites.snapshot_id and s.owner = auth.uid()));

create policy "sites_owner_delete" on fortimanager_sites
  for delete
  using (exists (select 1 from fortimanager_snapshots s where s.id = fortimanager_sites.snapshot_id and s.owner = auth.uid()));


drop policy if exists "interfaces_owner_select" on fortimanager_interfaces;
drop policy if exists "interfaces_owner_insert" on fortimanager_interfaces;
drop policy if exists "interfaces_owner_update" on fortimanager_interfaces;
drop policy if exists "interfaces_owner_delete" on fortimanager_interfaces;

create policy "interfaces_owner_select" on fortimanager_interfaces
  for select
  using (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_interfaces.site_id and s.owner = auth.uid()));

create policy "interfaces_owner_insert" on fortimanager_interfaces
  for insert
  with check (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_interfaces.site_id and s.owner = auth.uid()));

create policy "interfaces_owner_update" on fortimanager_interfaces
  for update
  using (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_interfaces.site_id and s.owner = auth.uid()))
  with check (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_interfaces.site_id and s.owner = auth.uid()));

create policy "interfaces_owner_delete" on fortimanager_interfaces
  for delete
  using (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_interfaces.site_id and s.owner = auth.uid()));


drop policy if exists "routes_owner_select" on fortimanager_routes;
drop policy if exists "routes_owner_insert" on fortimanager_routes;
drop policy if exists "routes_owner_update" on fortimanager_routes;
drop policy if exists "routes_owner_delete" on fortimanager_routes;

create policy "routes_owner_select" on fortimanager_routes
  for select
  using (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_routes.site_id and s.owner = auth.uid()));

create policy "routes_owner_insert" on fortimanager_routes
  for insert
  with check (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_routes.site_id and s.owner = auth.uid()));

create policy "routes_owner_update" on fortimanager_routes
  for update
  using (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_routes.site_id and s.owner = auth.uid()))
  with check (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_routes.site_id and s.owner = auth.uid()));

create policy "routes_owner_delete" on fortimanager_routes
  for delete
  using (exists (select 1 from fortimanager_sites st join fortimanager_snapshots s on st.snapshot_id = s.id where st.id = fortimanager_routes.site_id and s.owner = auth.uid()));
