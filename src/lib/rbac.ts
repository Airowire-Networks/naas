/**
 * Role-Based Access Control Configuration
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

// ── Shared routes ───────────────────────────────────────────
const commonRoutes = ['/dashboard', '/documents', '/profile', '/upload'];

const allowedRoutesByRole: Record<UserType, string[]> = {
  admin: ['*'],

  operations: [...commonRoutes, '/inventory', '/delivery', '/labelling', '/sales-management'],

  finance: [...commonRoutes, '/subscriptions', '/invoices', '/sales-management'],

  project_manager: [
    ...commonRoutes,
    '/sales-management', // ✅ FIXED
    '/inventory', '/delivery', '/labelling',
    '/project-manager', '/project-manager/dashboard',
    '/project-manager/load-site', '/project-manager/device-configurations',
    '/stores/add', '/additional-assets',
    '/project-operations/store-onboarding',
    '/vendors/overview', '/vendors/board', '/vendors/passive', '/vendors/isp',
    '/invoices',
  ],

  engineering: [
    ...commonRoutes,
    '/sales-management', // optional access
    '/engineering/my-heatmaps',
    '/engineering/device-configurations'
  ],

  vendors: [
    ...commonRoutes,
    '/vendors', '/vendors/overview', '/vendors/board',
    '/vendors/passive', '/vendors/isp'
  ],

  isp: [...commonRoutes, '/isp-management'],
  network: [...commonRoutes, '/network-operations'],
  reports: [...commonRoutes, '/reports'],
};

// ── Access control ───────────────────────────────────────────
export function canAccessRoute(
  userType: UserType | undefined,
  routePath: string
): boolean {
  if (!userType) return false;

  if (userType === 'admin') return true;

  const allowed = allowedRoutesByRole[userType] ?? commonRoutes;

  return allowed.some(route =>
    route === '*' ||
    routePath === route ||
    (route !== '/' && routePath.startsWith(route + '/'))
  );
}

// ── Menu definitions ─────────────────────────────────────────
const MENU_DASHBOARD: MenuItem = { title: 'Dashboard', url: '/dashboard', subItems: [] };
const MENU_DOCUMENTS: MenuItem = { title: 'Documents', url: '/documents', subItems: [] };

const MENU_SALES: MenuItem = {
  title: 'Sales Management',
  url: '/sales-management', // ✅ FIXED
  subItems: []
};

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
  title: 'Project Operations',
  url: '/project-manager/dashboard',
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

const MENU_SETTINGS_ADMIN: MenuItem = {
  title: 'Settings', url: '',
  subItems: [
    { title: 'Users', url: '/users', subItems: [] },
    { title: 'Roles', url: '/roles', subItems: [] },
    { title: 'Document Permissions', url: '/document-permissions', subItems: [] },
  ],
};

// ── Menu per role ────────────────────────────────────────────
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
    MENU_SETTINGS_ADMIN,
  ],
  operations: [MENU_DASHBOARD, MENU_SALES, MENU_OPERATIONS, MENU_DOCUMENTS],
  finance: [MENU_DASHBOARD, MENU_SALES, MENU_FINANCE, MENU_DOCUMENTS],
  project_manager: [
    MENU_DASHBOARD,
    MENU_SALES, // ✅ FIXED
    MENU_OPERATIONS,
    MENU_PROJECT_OPERATIONS,
    MENU_VENDORS,
    MENU_FINANCE,
    MENU_DOCUMENTS
  ],
  engineering: [MENU_DASHBOARD, MENU_ENGINEERING, MENU_DOCUMENTS],
  vendors: [MENU_DASHBOARD, MENU_VENDORS, MENU_DOCUMENTS],
  isp: [MENU_DASHBOARD, MENU_ISP, MENU_DOCUMENTS],
  network: [MENU_DASHBOARD, MENU_NETWORK, MENU_DOCUMENTS],
  reports: [MENU_DASHBOARD, MENU_REPORTS, MENU_DOCUMENTS],
};

// ── Helpers ─────────────────────────────────────────────────
export function getMenuForUserType(userType: UserType | undefined): MenuItem[] {
  if (!userType || !menuByType[userType]) return [];
  return menuByType[userType];
}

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

// ✅ REQUIRED (fixes your build error)
export function isAdminRole(userType: UserType | undefined): boolean {
  return userType === 'admin';
}
