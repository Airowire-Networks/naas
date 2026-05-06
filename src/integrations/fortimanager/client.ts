/**
 * FortiManager lightweight client
 * - Reads credentials passed in and performs a GET against a common status endpoint.
 * - Supports either a bearer token (`token`) or basic auth (`username` + `password`).
 * - This is intentionally minimal and defensive; adapt endpoints to your FortiManager API.
 */

const DEFAULT_INFO_PATH = '/api/v2/monitor/system/status';

export type FortiManagerConfig = {
  baseUrl: string;
  token?: string;
  username?: string;
  password?: string;
  infoPath?: string;
};

export type FortiInfo = {
  name?: string;
  id?: string;
  version?: string;
  raw?: any;
};

function buildHeaders(cfg: FortiManagerConfig) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.token) {
    headers['Authorization'] = `Bearer ${cfg.token}`;
  } else if (cfg.username && cfg.password) {
    const basic = btoa(`${cfg.username}:${cfg.password}`);
    headers['Authorization'] = `Basic ${basic}`;
  }
  return headers;
}

export async function fetchFortiInfo(cfg: FortiManagerConfig): Promise<FortiInfo> {
  if (!cfg || !cfg.baseUrl) throw new Error('FortiManager baseUrl is required');

  const url = new URL((cfg.infoPath || DEFAULT_INFO_PATH), cfg.baseUrl).toString();

  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(cfg),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`FortiManager request failed: ${res.status} ${res.statusText} - ${text}`);
  }

  const json = await res.json().catch(() => null);

  // Try to map common fields - adapt as needed for your FortiManager responses
  const info: FortiInfo = { raw: json };
  if (json) {
    if (json.hostname) info.name = json.hostname;
    if (json.system && json.system.hostname) info.name = info.name || json.system.hostname;
    if (json.id) info.id = json.id;
    if (json.version) info.version = json.version;
    if (!info.name && json.fmg && json.fmg.hostname) info.name = json.fmg.hostname;
  }

  return info;
}

export default { fetchFortiInfo };
