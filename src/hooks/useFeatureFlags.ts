import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { apiGet } from '@/lib/api';

type FlagMap = Record<string, boolean>;

export function useFeatureFlags() {
  const { user, session } = useAuth();
  const [perUser, setPerUser] = useState<FlagMap>({});
  const [globalFlags, setGlobalFlags] = useState<FlagMap>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

  const refresh = async () => {
    if (!user || !session) {
      setLoading(false);
      setHasError(false);
      return;
    }

    setLoading(true);
    setHasError(false);

    try {
      const [globalRes, userRes] = await Promise.all([
        apiGet('/api/feature-flags/'),
        apiGet('/api/user-feature-flags/'),
      ]);

      // Log API responses for debugging
      console.log('[Feature Flags] Global API response:', {
        ok: globalRes.ok,
        status: globalRes.status,
        error: globalRes.error,
      });
      console.log('[Feature Flags] User API response:', {
        ok: userRes.ok,
        status: userRes.status,
        error: userRes.error,
      });

      // Handle 401 Unauthorized - token issue
      if (globalRes.status === 401 || userRes.status === 401) {
        console.warn('[Feature Flags] Authentication failed (401). Token may be invalid or expired.');
        setHasError(true);
        setGlobalFlags({});
        setPerUser({});
      } else {
        // Process successful responses
        const globalData = globalRes.ok && globalRes.data ? globalRes.data : [];
        const userData = userRes.ok && userRes.data ? userRes.data : [];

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
        setHasError(false);
      }
    } catch (error) {
      console.error('[Feature Flags] Unexpected error:', error);
      setHasError(true);
      // Don't clear flags on error - keep previous state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    refresh();
  }, [user?.id, session]);

  const has = useMemo(() => {
    return (name: string) => {
      // Always show these items regardless of feature flags
      const alwaysShow = ['Dashboard', 'Sales', 'Documents', 'FortiManager'];
      if (alwaysShow.includes(name)) return true;

      // Check per-user flags first
      if (name in perUser) return !!perUser[name];
      // Then global flags
      if (name in globalFlags) return !!globalFlags[name];
      // Default: show unless explicitly disabled
      return true;
    };
  }, [perUser, globalFlags]);

  const all = useMemo(() => ({ perUser, global: globalFlags }), [perUser, globalFlags]);

  return { loading, has, flags: all, refresh, hasError };
}
