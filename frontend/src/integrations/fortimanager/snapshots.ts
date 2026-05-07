import { supabase } from '@/integrations/supabase/client';

export async function fetchLatestSnapshotForOwner(ownerId: string) {
  const { data, error } = await supabase
    .from('fortimanager_snapshots')
    .select('id,fetched_at')
    .eq('owner', ownerId)
    .order('fetched_at', { ascending: false })
    .limit(1)
    .single();
  if (error) throw error;
  return data;
}

export async function fetchSitesForSnapshot(snapshotId: string) {
  const { data, error } = await supabase.from('fortimanager_sites').select('*').eq('snapshot_id', snapshotId);
  if (error) throw error;
  return data;
}

export async function fetchInterfacesForSite(siteId: string) {
  const { data, error } = await supabase.from('fortimanager_interfaces').select('*').eq('site_id', siteId);
  if (error) throw error;
  return data;
}
