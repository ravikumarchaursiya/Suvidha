export type UserRole = 'Super Admin' | 'Centre Manager' | 'Field Supervisor' | 'Viewer';

export interface NavItem {
  id: string;
  label: string;
  route: string;
  icon:
    | 'dashboard'
    | 'centres'
    | 'users'
    | 'roles'
    | 'reports'
    | 'attendance'
    | 'dashboard-report'
    | 'expense-report'
    | 'auditor-report';
  roles: UserRole[];
  description: string;
}

export const ALL_ROLES: UserRole[] = [
  'Super Admin',
  'Centre Manager',
  'Field Supervisor',
  'Viewer',
];

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    route: '/dashboard',
    icon: 'dashboard',
    roles: ['Super Admin', 'Centre Manager', 'Field Supervisor', 'Viewer'],
    description: 'KPI overview & interactive analytics',
  },
  {
    id: 'users',
    label: 'Manage Users',
    route: '/users',
    icon: 'users',
    roles: ['Super Admin', 'Centre Manager'],
    description: 'User directory & centre assignments',
  },
  {
    id: 'centres',
    label: 'Manage Centres',
    route: '/centres',
    icon: 'centres',
    roles: ['Super Admin','Centre Manager'],
    description: 'Centre directory and capacity',
  },
  {
    id: 'roles',
    label: 'Manage Roles',
    route: '/roles',
    icon: 'roles',
    roles: ['Super Admin'],
    description: 'Role definitions & permission matrix',
  },
  {
    id: 'reports',
    label: 'Reports',
    route: '/reports',
    icon: 'reports',
    roles: ['Super Admin', 'Centre Manager', 'Field Supervisor', 'Viewer'],
    description: 'Operational reports & CSV/PDF export',
  },
  {
    id: 'attendance',
    label: 'Attendance',
    route: '/attendance',
    icon: 'attendance',
    roles: ['Super Admin', 'Centre Manager', 'Field Supervisor', 'Viewer'],
    description: 'Daily attendance & shift tracking',
  },
  {
    id: 'dashboard-report',
    label: 'Dashboard Report',
    route: '/reports/dashboard',
    icon: 'dashboard-report',
    roles: ['Super Admin', 'Centre Manager', 'Field Supervisor', 'Viewer'],
    description: 'Executive KPI & centre performance report',
  },
  {
    id: 'expense-report',
    label: 'Expense Report',
    route: '/reports/expense',
    icon: 'expense-report',
    roles: ['Super Admin', 'Centre Manager', 'Viewer'],
    description: 'Centre operational expenses & budget tracking',
  },
  {
    id: 'auditor-report',
    label: 'Auditor Report',
    route: '/reports/auditor',
    icon: 'auditor-report',
    roles: ['Super Admin', 'Centre Manager', 'Viewer'],
    description: 'Compliance audits & inspection findings',
  },
];

export function getNavItemsForRole(role: UserRole | null): NavItem[] {
  if (!role) return [];
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function findActiveNavItem(url: string): NavItem | null {
  const cleanUrl = url.split('?')[0];
  const sorted = [...NAV_ITEMS].sort((a, b) => b.route.length - a.route.length);
  return sorted.find((item) => cleanUrl === item.route || cleanUrl.startsWith(`${item.route}/`)) ?? null;
}

export function hasRouteAccess(role: UserRole | null, url: string): boolean {
  if (!role) return false;
  const matched = findActiveNavItem(url);
  if (!matched) return true;
  return matched.roles.includes(role);
}
