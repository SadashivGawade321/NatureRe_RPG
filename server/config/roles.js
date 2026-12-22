/**
 * Role-Based Access Control (RBAC) definitions for Nature:re Urban.
 * Enforces permissions at the API/controller layer across all four roles.
 */
export const ROLES = {
  TOP_MANAGEMENT: 'TOP_MANAGEMENT',
  TEAM: 'TEAM',
  SITE_STAFF: 'SITE_STAFF',
  PARTNER: 'PARTNER',
};

export const ROLE_LABELS = {
  [ROLES.TOP_MANAGEMENT]: 'Top Management',
  [ROLES.TEAM]: 'nature:re Team',
  [ROLES.SITE_STAFF]: 'Site Staff',
  [ROLES.PARTNER]: 'Partners & Donors',
};

export const PERMISSIONS = {
  VIEW_ALL_SITES: 'view_all_sites',
  VIEW_ASSIGNED_SITES: 'view_assigned_sites',
  MANAGE_SITES: 'manage_sites',
  MANAGE_PROJECTS_TASKS: 'manage_projects_tasks',
  REVIEW_SUBMISSIONS: 'review_submissions',
  SUBMIT_FIELD_REPORTS: 'submit_field_reports',
  EDIT_OWN_FIELD_REPORTS: 'edit_own_field_reports',
  VIEW_BUDGET_DETAILS: 'view_budget_details',
  MANAGE_BUDGETS: 'manage_budgets',
  VIEW_PARTNER_ADMIN: 'view_partner_admin',
  MANAGE_PARTNERS: 'manage_partners',
  VIEW_AUDIT_LOGS: 'view_audit_logs',
  EXPORT_REPORTS: 'export_reports',
  CONFIGURE_SETTINGS: 'configure_settings',
  VIEW_TEAM_ACCESS: 'view_team_access',
  MANAGE_TEAM_ACCESS: 'manage_team_access',
};

export const ROLE_PERMISSIONS = {
  [ROLES.TOP_MANAGEMENT]: [
    PERMISSIONS.VIEW_ALL_SITES,
    PERMISSIONS.VIEW_BUDGET_DETAILS,
    PERMISSIONS.VIEW_PARTNER_ADMIN,
    PERMISSIONS.VIEW_AUDIT_LOGS,
    PERMISSIONS.EXPORT_REPORTS,
    PERMISSIONS.VIEW_TEAM_ACCESS,
  ],
  [ROLES.TEAM]: [
    PERMISSIONS.VIEW_ALL_SITES,
    PERMISSIONS.MANAGE_SITES,
    PERMISSIONS.MANAGE_PROJECTS_TASKS,
    PERMISSIONS.REVIEW_SUBMISSIONS,
    PERMISSIONS.VIEW_BUDGET_DETAILS,
    PERMISSIONS.MANAGE_BUDGETS,
    PERMISSIONS.VIEW_PARTNER_ADMIN,
    PERMISSIONS.MANAGE_PARTNERS,
    PERMISSIONS.VIEW_AUDIT_LOGS,
    PERMISSIONS.EXPORT_REPORTS,
    PERMISSIONS.CONFIGURE_SETTINGS,
    PERMISSIONS.VIEW_TEAM_ACCESS,
    PERMISSIONS.MANAGE_TEAM_ACCESS,
  ],
  [ROLES.SITE_STAFF]: [
    PERMISSIONS.VIEW_ASSIGNED_SITES,
    PERMISSIONS.SUBMIT_FIELD_REPORTS,
    PERMISSIONS.EDIT_OWN_FIELD_REPORTS,
  ],
  [ROLES.PARTNER]: [
    PERMISSIONS.VIEW_ASSIGNED_SITES,
    PERMISSIONS.EXPORT_REPORTS,
  ],
};

export function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes(permission);
}
