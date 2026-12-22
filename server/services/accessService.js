/**
 * Backend data-level access control service.
 * Enforces site visibility for Partners (many-to-many PartnerSiteMapping)
 * and Site Staff (assignedSiteIds) across all queries.
 */
import { ROLES } from '../config/roles.js';
import { getStore } from './dataStore.js';

export function getPermittedSiteIds(user) {
  const store = getStore();
  if (!user) return [];

  if (user.role === ROLES.TOP_MANAGEMENT || user.role === ROLES.TEAM) {
    return store.sites.map((s) => s.id);
  }

  if (user.role === ROLES.SITE_STAFF) {
    return Array.isArray(user.assignedSiteIds) ? user.assignedSiteIds : [];
  }

  if (user.role === ROLES.PARTNER) {
    if (!user.partnerId) return [];
    const activeMappings = store.partnerSiteMappings.filter(
      (m) => m.partnerId === user.partnerId && m.active
    );
    return activeMappings.map((m) => m.siteId);
  }

  return [];
}

export function canUserAccessSite(user, siteId) {
  const permitted = getPermittedSiteIds(user);
  return permitted.includes(siteId);
}
