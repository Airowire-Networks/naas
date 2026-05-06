import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { fetchFortiInfo, FortiManagerConfig } from "@/integrations/fortimanager/client";
import { upsertFortiConfig, getFortiConfig } from "@/integrations/fortimanager/supabase";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = 'fortimanager.config';

export default function FortiManagerSettings() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [cfg, setCfg] = useState<FortiManagerConfig>({ baseUrl: '' });

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        // Try server-side first
        const { data: { user } } = await (supabase as any).auth.getUser();
        if (user) {
          const serverCfg = await getFortiConfig(user.id);
          if (serverCfg && mounted) {
            setCfg({
              baseUrl: serverCfg.base_url,
              token: serverCfg.token,
              username: serverCfg.username,
              password: serverCfg.password,
              infoPath: serverCfg.info_path,
            } as FortiManagerConfig);
            return;
          }
        }

        // Fallback to localStorage
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw && mounted) setCfg(JSON.parse(raw));
      } catch (e) {
        console.error('Error reading fortimanager config', e);
      }
    }
    load();
    return () => { mounted = false };
  }, []);

  const handleChange = (k: keyof FortiManagerConfig, v: string) => {
    setCfg((prev) => ({ ...prev, [k]: v }));
  };

  const save = () => {
    (async () => {
      try {
        const { data: { user } } = await (supabase as any).auth.getUser();
        if (!user) {
          // save to local if not signed in
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
          toast({ title: 'Saved FortiManager settings (local)' });
          return;
        }

        await upsertFortiConfig(user.id, cfg as any);
        toast({ title: 'Saved FortiManager settings' });
      } catch (e) {
        console.error(e);
        toast({ title: 'Error saving settings', variant: 'destructive' });
      }
    })();
  };

  const testConnection = async () => {
    setLoading(true);
    try {
      const info = await fetchFortiInfo(cfg as FortiManagerConfig);
      toast({ title: 'Connection successful', description: info.name || 'OK' });
    } catch (e: any) {
      console.error(e);
      toast({ title: 'Connection failed', description: e?.message || String(e), variant: 'destructive' });
    }
    setLoading(false);
  };

  return (
    <div className="max-w-xl mx-auto mt-10">
      <Card>
        <CardHeader>
          <CardTitle>FortiManager Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Base URL</Label>
            <Input value={cfg.baseUrl || ''} onChange={e => handleChange('baseUrl', e.target.value)} placeholder="https://fortimanager.example.com" />
          </div>
          <div className="space-y-2">
            <Label>Token (preferred)</Label>
            <Input value={cfg.token || ''} onChange={e => handleChange('token', e.target.value)} placeholder="API token (Bearer)" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Username</Label>
              <Input value={cfg.username || ''} onChange={e => handleChange('username', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input value={cfg.password || ''} onChange={e => handleChange('password', e.target.value)} type="password" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Info endpoint (optional)</Label>
            <Input value={cfg.infoPath || ''} onChange={e => handleChange('infoPath', e.target.value)} placeholder="/api/v2/monitor/system/status" />
          </div>

          <div className="flex gap-2">
            <Button onClick={save}>Save</Button>
            <Button variant="secondary" onClick={testConnection} disabled={loading || !cfg.baseUrl}>Test Connection</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
