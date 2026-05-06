import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { fetchFortiInfo, FortiInfo, FortiManagerConfig } from "@/integrations/fortimanager/client";
import { useToast } from "@/hooks/use-toast";
import { NavLink } from "@/components/NavLink";

const STORAGE_KEY = 'fortimanager.config';

export default function FortiManagerOverview() {
  const { toast } = useToast();
  const [info, setInfo] = useState<FortiInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [cfg, setCfg] = useState<FortiManagerConfig | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setCfg(JSON.parse(raw));
    } catch (e) {
      console.error('Error reading config', e);
    }
  }, []);

  useEffect(() => {
    if (!cfg || !cfg.baseUrl) return;
    setLoading(true);
    fetchFortiInfo(cfg).then((res) => {
      setInfo(res);
    }).catch((e) => {
      console.error(e);
      toast({ title: 'Error fetching FortiManager info', description: e?.message || String(e), variant: 'destructive' });
    }).finally(() => setLoading(false));
  }, [cfg, toast]);

  if (!cfg || !cfg.baseUrl) {
    return (
      <div className="max-w-xl mx-auto mt-10">
        <Card>
          <CardHeader>
            <CardTitle>FortiManager</CardTitle>
          </CardHeader>
          <CardContent>
            <p>No FortiManager configured. Please add credentials in <NavLink to="/fortimanager/settings">Settings</NavLink>.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto mt-10">
      <Card>
        <CardHeader>
          <CardTitle>FortiManager Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="text-sm text-muted-foreground">Base URL</div>
            <div className="font-medium">{cfg.baseUrl}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Name</div>
            <div className="font-medium">{loading ? 'Loading...' : (info?.name || '-')}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">ID</div>
            <div className="font-medium">{info?.id || '-'}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Version</div>
            <div className="font-medium">{info?.version || '-'}</div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => { setInfo(null); setCfg(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')); }}>Refresh</Button>
            <NavLink to="/fortimanager/settings">Settings</NavLink>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
