// Supabase Edge Function: poll-fortimanager
// This function reads the FortiManager config for each owner and polls FMG endpoints,
// then writes normalized snapshots into the snapshot tables.

import { serve } from 'std/server';
import fetch from 'node-fetch';
import { createClient } from '@supabase/supabase-js';

// NOTE: When deploying as a Supabase Edge Function, use environment variables
// for SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. For local development, configure .env.
const SUPABASE_URL = (globalThis as any).Deno?.env?.get('SUPABASE_URL') || process.env.SUPABASE_URL;
const SUPABASE_KEY = (globalThis as any).Deno?.env?.get('SUPABASE_SERVICE_ROLE_KEY') || process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(SUPABASE_URL as string, SUPABASE_KEY as string);

function buildHeaders(cfg: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.token) headers['Authorization'] = `Bearer ${cfg.token}`;
  else if (cfg.username && cfg.password) headers['Authorization'] = 'Basic ' + Buffer.from(`${cfg.username}:${cfg.password}`).toString('base64');
  return headers;
}

async function fetchDevices(baseUrl: string, headers: any) {
  const res = await fetch(`${baseUrl}/api/v2/monitor/device`, { headers });
  if (!res.ok) {
    // try alternate endpoint
    const alt = await fetch(`${baseUrl}/api/v2/cmdb/device`, { headers });
    if (!alt.ok) throw new Error(`FMG devices fetch failed: ${res.status}`);
    return alt.json();
  }
  return res.json();
}

async function fetchInterfaces(baseUrl: string, headers: any, deviceId: string) {
  const tryUrls = [
    `${baseUrl}/api/v2/monitor/system/interface?device=${deviceId}`,
    `${baseUrl}/api/v2/cmdb/system/interface?device=${deviceId}`,
  ];
  for (const url of tryUrls) {
    try {
      const r = await fetch(url, { headers });
      if (!r.ok) continue;
      const j = await r.json();
      return j;
    } catch (e) {
      continue;
    }
  }
  return [];
}

async function fetchRoutes(baseUrl: string, headers: any, deviceId: string) {
  const tryUrls = [
    `${baseUrl}/api/v2/monitor/router/route?device=${deviceId}`,
    `${baseUrl}/api/v2/cmdb/router/route?device=${deviceId}`,
  ];
  for (const url of tryUrls) {
    try {
      const r = await fetch(url, { headers });
      if (!r.ok) continue;
      const j = await r.json();
      return j;
    } catch (e) {
      continue;
    }
  }
  return [];
}

function guessRoleFromInterfaceName(name: string) {
  if (!name) return 'other';
  if (/wan|isp|ppp|port1|port2/i.test(name)) return 'wan';
  return 'other';
}

function determineActiveIsp(interfaces: any[], routes: any[]) {
  // Find default routes
  const defaults = (routes || []).filter((r: any) => {
    const dst = (r.dst || r.prefix || r.destination || '').toString();
    return dst === '0.0.0.0/0' || dst === '0.0.0.0' || dst === '::/0';
  });

  if (defaults.length === 0) return { active: null, reason: 'no-default-route' };

  // Choose route with lowest metric
  defaults.sort((a: any, b: any) => (a.metric || 0) - (b.metric || 0));
  const chosen = defaults[0];

  // Try to match interface by name or nexthop
  const ifaceName = chosen.interface || chosen.iface || chosen.via || null;
  if (ifaceName) {
    const matched = interfaces.find((i: any) => (i.interface_name || i.name || '').toLowerCase().includes(ifaceName.toLowerCase()));
    if (matched) return { active: matched.interface_name || matched.name, reason: 'route-interface-match' };
  }

  // Try nexthop matching IP to interface ip
  const nh = chosen.nexthop || chosen.gateway || chosen.next_hop || chosen.nexthop_ip;
  if (nh) {
    const matched = interfaces.find((i: any) => (i.ip || i.ip_addr || i.address || '').toString().startsWith((nh || '').toString().split('/')[0]));
    if (matched) return { active: matched.interface_name || matched.name, reason: 'route-nexthop-match' };
  }

  return { active: null, reason: 'no-match' };
}

async function pollAll() {
  // Get all configured owners and their FMG configs
  const { data: configs, error: cfgErr } = await supabase.from('fortimanager_configs').select('*');
  if (cfgErr) throw cfgErr;
  if (!configs || configs.length === 0) return;

  for (const cfg of configs) {
    try {
      const ownerId = cfg.owner;
      const fm = { base_url: cfg.base_url, token: cfg.token, username: cfg.username, password: cfg.password, info_path: cfg.info_path };
      const baseUrl = (fm.base_url || '').replace(/\/$/, '');
      const headers = buildHeaders(fm);

      const devicesPayload = await fetchDevices(baseUrl, headers);
      const devices = devicesPayload?.data || devicesPayload || [];

      const raw = { devices: devicesPayload };

      // Insert snapshot (owner must match auth when RLS enabled; using service role key bypasses RLS)
      const { data: snap } = await supabase.from('fortimanager_snapshots').insert({ owner: ownerId, raw }).select().limit(1).single();
      const snapshotId = snap?.id;

      // For each device, fetch interfaces and routes and insert normalized rows
      for (const device of devices) {
        const siteName = device.site_name || device.site || device.name || device.hostname || 'unknown';
        const site_external_id = device.site_id || device.id || device.serial || device.device_id || null;

        const { data: siteRow } = await supabase.from('fortimanager_sites').insert({ snapshot_id: snapshotId, site_id: site_external_id, site_name: siteName, active_isp: null, status: 'unknown' }).select().limit(1).single();
        const siteRowId = siteRow?.id;

        // Fetch interfaces and routes for this device
        const interfacesRaw = await fetchInterfaces(baseUrl, headers, device.id || device.device_id || device.serial || '');
        const routesRaw = await fetchRoutes(baseUrl, headers, device.id || device.device_id || device.serial || '');

        const interfaces = (interfacesRaw?.data || interfacesRaw || []).map((i: any) => ({
          interface_name: i.name || i.interface || i.ifname || i.ifname_raw || i.iface || i.ifname || i.interface_name,
          ip: i.ip || i.ip_addr || i.address || (i.ipv4 && i.ipv4.address) || null,
          prefix: i.netmask || i.prefix || i.prefix_len || null,
          gateway: i.gateway || i.gw || null,
          role: guessRoleFromInterfaceName(i.name || i.ifname || i.interface),
          status: i.status || i.link || 'unknown',
        }));

        const { error: ifErr } = await supabase.from('fortimanager_interfaces').insert(interfaces.map((it: any) => ({ site_id: siteRowId, ...it })));
        if (ifErr) console.error('Error inserting interfaces', ifErr);

        const routes = (routesRaw?.data || routesRaw || []).map((r: any) => ({
          prefix: r.dst || r.prefix || r.destination || null,
          nexthop: r.gateway || r.nexthop || r.next_hop || null,
          interface: r.interface || r.iface || r.via || null,
          proto: r.proto || r.protocol || null,
          metric: r.metric || r.distance || null,
        }));

        const { error: rtErr } = await supabase.from('fortimanager_routes').insert(routes.map((rt: any) => ({ site_id: siteRowId, ...rt })));
        if (rtErr) console.error('Error inserting routes', rtErr);

        // Determine active ISP and status
        const det = determineActiveIsp(interfaces, routes);
        let activeIspLabel = null;
        if (det.active) {
          // Map to ISP1/ISP2 based on interface ordering / naming heuristics
          const idx = interfaces.findIndex((it: any) => (it.interface_name || '').toLowerCase().includes((det.active || '').toLowerCase()));
          activeIspLabel = idx === 0 ? 'ISP1' : idx === 1 ? 'ISP2' : det.active;
        }

        const status = activeIspLabel ? 'up' : 'down';

        const { error: updErr } = await supabase.from('fortimanager_sites').update({ active_isp: activeIspLabel, status }).eq('id', siteRowId);
        if (updErr) console.error('Error updating site row', updErr);
      }
    } catch (e) {
      console.error('Error polling FMG for cfg', cfg.id, e);
    }
  }
}

serve(async (req) => {
  try {
    await pollAll();
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e:any) {
    console.error(e);
    return new Response(JSON.stringify({ error: e?.message || String(e) }), { status: 500 });
  }
});
