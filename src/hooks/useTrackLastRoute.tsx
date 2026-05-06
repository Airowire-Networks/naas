import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Custom hook to track the last allowed route a user visited.
 * Stores in localStorage so users can navigate back even after page reloads.
 * 
 * Updates whenever user navigates to a new route (except auth routes and access-denied).
 */
export function useTrackLastRoute() {
  const location = useLocation();
  const pathname = location.pathname;

  useEffect(() => {
    // Don't track auth routes or access denied page
    const publicPaths = ['/auth', '/access-denied'];
    if (publicPaths.includes(pathname)) {
      return;
    }

    // Store the current route as the last allowed route
    // Only update if it's a different route to avoid thrashing on re-renders
    const lastRoute = localStorage.getItem('lastAllowedRoute');
    if (lastRoute !== pathname) {
      localStorage.setItem('lastAllowedRoute', pathname);
      console.debug(`📍 Tracked last route: ${pathname}`);
    }
  }, [pathname]);
}

/**
 * Get the last allowed route user visited, or fallback to their role's home page.
 */
export function getLastAllowedRoute(userTypeFallback: string = 'engineering'): string {
  const stored = localStorage.getItem('lastAllowedRoute');
  
  if (stored) {
    console.debug(`🔙 Using last allowed route: ${stored}`);
    return stored;
  }

  // Fallback to role-specific home page
  const homePage = userTypeFallback === 'engineering' ? '/engineering/my-heatmaps' : '/dashboard';
  console.debug(`⚠️ No last route stored, using fallback: ${homePage}`);
  return homePage;
}

/**
 * Clear the stored last route (useful on logout).
 */
export function clearLastRoute() {
  localStorage.removeItem('lastAllowedRoute');
  console.debug(`🗑️ Cleared last route`);
}
