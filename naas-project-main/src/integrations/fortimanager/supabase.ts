import { supabase } from "@/integrations/supabase/client";
import type { FortiManagerConfig } from "./client";

export async function getFortiConfig(ownerId?: string) {
  try {
    const q = supabase.from('fortimanager_configs').select('*').limit(1);
    if (ownerId) q.eq('owner', ownerId);
    const { data, error } = await q;
    if (error) throw error;
    return (data && data[0]) || null;
  } catch (e) {
    console.error('Error fetching FortiManager config from supabase', e);
    throw e;
  }
}

export async function upsertFortiConfig(ownerId: string, cfg: Partial<FortiManagerConfig> & { name?: string }) {
  try {
    const payload = {
      owner: ownerId,
      name: cfg.name || 'default',
      base_url: cfg.baseUrl,
      token: cfg.token || null,
      username: cfg.username || null,
      password: cfg.password || null,
      info_path: cfg.infoPath || null,
      updated_at: new Date().toISOString(),
    } as any;

    // Try update if exists
    const { data: existing } = await supabase.from('fortimanager_configs').select('id').eq('owner', ownerId).limit(1);
    if (existing && existing.length > 0) {
      const id = existing[0].id;
      const { error } = await supabase.from('fortimanager_configs').update(payload).eq('id', id);
      if (error) throw error;
      return true;
    }

    const { error } = await supabase.from('fortimanager_configs').insert(payload);
    if (error) throw error;
    return true;
  } catch (e) {
    console.error('Error upserting FortiManager config to supabase', e);
    throw e;
  }
}
