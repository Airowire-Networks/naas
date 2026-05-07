/**
 * Role-Based Access Control Configuration
 * Roles: admin (unrestricted) | operations | finance | project_manager |
 *        engineering | vendors | isp | network | reports
 */

export type UserType =
  | 'admin'
  | 'operations'
  | 'finance'
  | 'project_manager'
  | 'engineering'
  | 'vendors'
  | 'isp'
  | 'network'
  | 'reports';

export const ROLE_LABELS: Record<UserType, string> = {
  admin: 'Admin',
  operations: 'Operations',
  finance: 'Finance',
  project_manager: 'Project Manager',
  engineering: 'Engineering',
  vendors: 'Vendors',
  isp: 'ISP Management',
  network: 'Network Operations',
  reports: 'Reports',
};

export const ALL_ROLES: UserType[] = [
  'admin', 'operations', 'finance', 'project_manager',
  'engineering', 'vendors', 'isp', 'network', 'reports',
];

export interface MenuItem {
  title: string;
  url: string;
  subItems: MenuItem[];
}

// ── Shared route blocks ──────────────────────────────────────────────
const commonRoutes = ['/dashboard', '/documents', '/profile', '/upload'];

// Admin has unrestricted access (empty array means pass-through for `canAccessRoute`)
// Non-admin users: explicitly whitelisted routes only
const allowedRoutesByRole: Record<UserType, string[]> = {
  admin: [], // Empty = unrestricted access to all routes
  operations: [...commonRoutes, '/inventory', '/delivery', '/labelling', '/sales-management'],
  finance: [...commonRoutes, '/subscriptions', '/invoices', '/sales-management'],
  project_manager: [
    ...commonRoutes,
    '/inventory', '/delivery', '/labelling',
    '/project-manager', '/project-manager/dashboard',
    '/project-manager/load-site', '/project-manager/device-configurations',
    '/stores/add', '/additional-assets',
    '/project-operations/store-onboarding',
    '/vendors/overview', '/vendors/board', '/vendors/passive', '/vendors/isp',
    '/invoices',
  ],
  engineering: [...commonRoutes, '/engineering/my-heatmaps', '/engineering/device-configurations'],
  vendors: [...commonRoutes, '/vendors', '/vendors/overview', '/vendors/board', '/vendors/passive', '/vendors/isp'],
  isp: [...commonRoutes, '/isp-management'],
  network: [...commonRoutes, '/network-operations'],
  reports: [...commonRoutes, '/reports'],
};

// Admin-only routes that require explicit admin role (these are NEVER in allowedRoutesByRole)
const ADMIN_ONLY_ROUTES = ['/users', '/roles', '/role-comparison'];


// Routes that are reserved for the engineering role only — admins use project-manager equivalents
const ENGINEERING_ONLY_ROUTES = ['/engineering'];

/**
 * Returns true if the given role may access the route.
 * Admin: always true except engineering-specific routes. Others: whitelisted routes only.
 */
export function canAccessRoute(userType: UserType | undefined, routePath: string): boolean {
  if (!userType) return false;

  if (userType === 'admin') {
    return true;
  }

  const allowed = allowedRoutesByRole[userType] ?? commonRoutes;
  return allowed.some(route =>
    routePath === route || (route !== '/' && routePath.startsWith(route + '/'))
  );
}

// ── Menu building blocks ─────────────────────────────────────────────
const MENU_DASHBOARD: MenuItem = { title: 'Dashboard', url: '/dashboard', subItems: [] };
const MENU_DOCUMENTS: MenuItem = { title: 'Documents', url: '/documents', subItems: [] };

const MENU_OPERATIONS: MenuItem = {
  title: 'Operations', url: '',
  subItems: [
    { title: 'Inventory', url: '/inventory', subItems: [] },
    { title: 'Delivery', url: '/delivery', subItems: [] },
    { title: 'Labelling', url: '/labelling', subItems: [] },
  ],
};

const MENU_FINANCE: MenuItem = {
  title: 'Finance', url: '',
  subItems: [
    { title: 'Subscriptions', url: '/subscriptions', subItems: [] },
    { title: 'Invoices', url: '/invoices', subItems: [] },
  ],
};

const MENU_PROJECT_OPERATIONS: MenuItem = {
  title: 'Project Operations', url: '/project-manager/dashboard',
  subItems: [
    { title: 'Dashboard', url: '/project-manager/dashboard', subItems: [] },
    { title: 'Stores', url: '/stores/add', subItems: [] },
    { title: 'HeatMaps', url: '/project-operations/heatmap', subItems: [] },
    { title: 'Additional Assets', url: '/additional-assets', subItems: [] },
    { title: 'Store Onboarding', url: '/project-operations/store-onboarding', subItems: [] },
    { title: 'Reports', url: '/project-operations/reports', subItems: [] },
  ],
};

const MENU_ENGINEERING: MenuItem = {
  title: 'Engineering', url: '',
  subItems: [
    { title: 'My Heatmaps', url: '/engineering/my-heatmaps', subItems: [] },
    { title: 'Device Configurations', url: '/engineering/device-configurations', subItems: [] },
  ],
};

const MENU_VENDORS: MenuItem = {
  title: 'Vendors', url: '',
  subItems: [
    { title: 'Vendors Overview', url: '/vendors/overview', subItems: [] },
    { title: 'Vendor Board', url: '/vendors/board', subItems: [] },
    { title: 'Vendor Management', url: '/vendors', subItems: [] },
    { title: 'Passive Vendors', url: '/vendors/passive', subItems: [] },
    { title: 'ISP Vendors', url: '/vendors/isp', subItems: [] },
  ],
};

const MENU_ISP: MenuItem = { title: 'ISP Management', url: '/isp-management', subItems: [] };
const MENU_NETWORK: MenuItem = { title: 'Network Operations', url: '/network-operations', subItems: [] };
const MENU_REPORTS: MenuItem = { title: 'Reports', url: '/reports', subItems: [] };
const MENU_SALES: MenuItem = { title: 'Sales Management', url: '/sales-management', subItems: [] };

const MENU_FORTIMANAGER: MenuItem = {
  title: 'FortiManager', url: '/fortimanager',
  subItems: [
    { title: 'Overview', url: '/fortimanager', subItems: [] },
    { title: 'Settings', url: '/fortimanager/settings', subItems: [] },
    { title: 'Monitoring', url: '/fortimanager/monitoring', subItems: [] },
  ],
};

const MENU_SETTINGS_ADMIN: MenuItem = {
  title: 'Settings', url: '',
  subItems: [
    { title: 'Users', url: '/users', subItems: [] },
    { title: 'Roles', url: '/roles', subItems: [] },
    { title: 'Document Permissions', url: '/document-permissions', subItems: [] },
  ],
};

// ── Menu per role ────────────────────────────────────────────────────
export const menuByType: Record<UserType, MenuItem[]> = {
  admin: [
    MENU_DASHBOARD,
    MENU_SALES,
    MENU_OPERATIONS,
    MENU_FINANCE,
    MENU_PROJECT_OPERATIONS,
    MENU_ENGINEERING,
    MENU_DOCUMENTS,
    MENU_VENDORS,
    MENU_ISP,
    MENU_NETWORK,
    MENU_REPORTS,
    MENU_FORTIMANAGER,
    MENU_SETTINGS_ADMIN,
  ],
  operations: [MENU_DASHBOARD, MENU_SALES, MENU_OPERATIONS, MENU_DOCUMENTS],
  finance: [MENU_DASHBOARD, MENU_SALES, MENU_FINANCE, MENU_DOCUMENTS],
  project_manager: [MENU_DASHBOARD, MENU_OPERATIONS, MENU_PROJECT_OPERATIONS, MENU_VENDORS, MENU_FINANCE, MENU_DOCUMENTS],
  engineering:     [MENU_DASHBOARD, MENU_ENGINEERING, MENU_DOCUMENTS],
  vendors:         [MENU_DASHBOARD, MENU_VENDORS, MENU_DOCUMENTS],
  isp:             [MENU_DASHBOARD, MENU_ISP, MENU_DOCUMENTS],
  network:         [MENU_DASHBOARD, MENU_NETWORK, MENU_DOCUMENTS],
  reports:         [MENU_DASHBOARD, MENU_REPORTS, MENU_DOCUMENTS],
};

/** Get sidebar menu items for a user type */
export function getMenuForUserType(userType: UserType | undefined): MenuItem[] {
  if (!userType || !menuByType[userType]) return [];
  return menuByType[userType];
}

/**
 * Get the landing page route for a given role.
 * This is used to redirect users immediately after login to their role-specific dashboard.
 */
export function getLandingPageForRole(userType: UserType | undefined): string {
  if (!userType) return '/dashboard';
  
  const landingPages: Record<UserType, string> = {
    admin: '/dashboard',
    operations: '/dashboard',
    finance: '/dashboard',
    project_manager: '/dashboard',
    engineering: '/engineering/my-heatmaps',
    vendors: '/dashboard',
    isp: '/dashboard',
    network: '/dashboard',
    reports: '/dashboard',
  };
  
  return landingPages[userType] || '/dashboard';
}

/**
 * Verify if a role can access admin-only pages (Users, Roles, Settings)
 */
export function isAdminRole(userType: UserType | undefined): boolean {
  return userType === 'admin';
}

/**
 * Get protected (admin-only) routes
 */
export function getAdminOnlyRoutes(): string[] {
  return ['/users', '/roles', '/role-comparison', '/settings'];
}
