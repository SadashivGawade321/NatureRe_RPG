export const ROLES = {
  TOP_MANAGEMENT: 'TOP_MANAGEMENT',
  TEAM: 'TEAM',
  SITE_STAFF: 'SITE_STAFF',
  PARTNER: 'PARTNER',
};

export const NAV_ITEMS = [
  {
    path: '/',
    label: 'Overview',
    key: 'overview',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.SITE_STAFF, ROLES.PARTNER],
  },
  {
    path: '/projects',
    label: 'Project Tracking',
    key: 'projects',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.SITE_STAFF, ROLES.PARTNER],
  },
  {
    path: '/budgets',
    label: 'Budget Management',
    key: 'budgets',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.PARTNER],
  },
  {
    path: '/sites',
    label: 'Sites',
    key: 'sites',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.SITE_STAFF, ROLES.PARTNER],
  },
  {
    path: '/field-operations',
    label: 'Field Operations',
    key: 'field-operations',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.SITE_STAFF],
  },
  {
    path: '/partners',
    label: 'Partners',
    key: 'partners',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM],
  },
  {
    path: '/team-access',
    label: 'Team & Staff',
    key: 'team-access',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM],
  },
  {
    path: '/reports',
    label: 'Reports & Analytics',
    key: 'reports',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.PARTNER],
  },
  {
    path: '/notifications',
    label: 'Notifications',
    key: 'notifications',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.SITE_STAFF, ROLES.PARTNER],
  },
  {
    path: '/activity',
    label: 'Activity History',
    key: 'activity',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM],
  },
  {
    path: '/settings',
    label: 'Settings',
    key: 'settings',
    roles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.SITE_STAFF, ROLES.PARTNER],
  },
];

export function canSeeNavItem(userRole, item) {
  if (!userRole) return false;
  return item.roles.includes(userRole);
}
