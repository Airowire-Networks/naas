import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { fetchLatestSnapshotForOwner, fetchSitesForSnapshot, fetchInterfacesForSite } from '@/integrations/fortimanager/snapshots';
import { useAuth } from '@/hooks/useAuth';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';

export default function FortiManagerMonitoring() {
  const { user } = useAuth();
  const [sites, setSites] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const snap = await fetchLatestSnapshotForOwner(user.id);
        if (!snap) return;
        const siteRows = await fetchSitesForSnapshot(snap.id);
        const enriched = [];
        for (const s of siteRows) {
          const ifs = await fetchInterfacesForSite(s.id);
          // find ISP1/ISP2 by role or name heuristics - attempt to map
          const isp1 = ifs.find((i:any) => /wan1|isp1|wan-?primary/i.test(i.interface_name)) || ifs[0] || null;
          const isp2 = ifs.find((i:any) => /wan2|isp2|wan-?secondary/i.test(i.interface_name)) || ifs[1] || null;
          enriched.push({ site: s, isp1, isp2 });
        }
        if (mounted) setSites(enriched);
      } catch (e) {
        console.error(e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false };
  }, [user]);

  return (
    <div className="max-w-6xl mx-auto mt-8">
      <Card>
        <CardHeader>
          <CardTitle>FortiManager Monitoring</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between mb-4">
            <div>Shows latest snapshot for your FortiManager-managed sites.</div>
            <div><Button onClick={() => window.location.reload()}>Refresh</Button></div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Site</TableHead>
                <TableHead>ISP1 IP</TableHead>
                <TableHead>ISP1 Subnet</TableHead>
                <TableHead>ISP2 IP</TableHead>
                <TableHead>ISP2 Subnet</TableHead>
                <TableHead>Active ISP</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sites.map(({ site, isp1, isp2 }) => (
                <TableRow key={site.id}>
                  <TableCell>{site.site_name || site.site_id}</TableCell>
                  <TableCell>{isp1?.ip || '-'}</TableCell>
                  <TableCell>{isp1?.prefix || '-'}</TableCell>
                  <TableCell>{isp2?.ip || '-'}</TableCell>
                  <TableCell>{isp2?.prefix || '-'}</TableCell>
                  <TableCell>{site.active_isp || '-'}</TableCell>
                  <TableCell>{site.status || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {loading && <div className="text-sm text-muted-foreground mt-4">Loading...</div>}
        </CardContent>
      </Card>
    </div>
  );
}
