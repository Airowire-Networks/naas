import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

type FlagMap = Record<string, boolean>;

export function useFeatureFlags() {
  const { user, session } = useAuth();
  const [perUser, setPerUser] = useState<FlagMap>({});
  const [globalFlags, setGlobalFlags] = useState<FlagMap>({});
  const [loading, setLoading] = useState<boolean>(true);

  const refresh = async () => {
    if (!user || !session) { setLoading(false); return; }
    setLoading(true);
    try {
      const [globalRes, userRes] = await Promise.all([
        fetch(`${API_URL}/api/feature-flags/`, { headers: { 'Authorization': `Bearer ${session}` } }),
        fetch(`${API_URL}/api/user-feature-flags/`, { headers: { 'Authorization': `Bearer ${session}` } }),
      ]);
      const globalData = globalRes.ok ? await globalRes.json() : [];
      const userData = userRes.ok ? await userRes.json() : [];

      const g: FlagMap = {};
      (Array.isArray(globalData) ? globalData : globalData.results || []).forEach((row: any) => {
        g[row.feature_name || row.name] = !!row.enabled;
      });
      const u: FlagMap = {};
      (Array.isArray(userData) ? userData : userData.results || []).forEach((row: any) => {
        u[row.feature_name || row.name] = !!row.enabled;
      });
      setGlobalFlags(g);
      setPerUser(u);
    } catch {
      // silently fail — feature flags are non-critical
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    refresh();
  }, [user?.id]);

  const has = useMemo(() => {
    return (name: string) => {
      if (name in perUser) return !!perUser[name];
      if (name in globalFlags) return !!globalFlags[name];
      return true; // default: show features unless explicitly disabled
    };
  }, [perUser, globalFlags]);

  const all = useMemo(() => ({ perUser, global: globalFlags }), [perUser, globalFlags]);

  return { loading, has, flags: all, refresh };
}
