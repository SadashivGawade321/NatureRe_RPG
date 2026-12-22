import express from 'express';
import { PERMISSIONS, ROLES } from '../config/roles.js';
import { authenticate, enforceSiteParamAccess, requirePermission } from '../middleware/auth.js';
import { recordActivity } from '../services/auditService.js';
import { getFilteredDashboardData } from '../services/dashboardService.js';
import { getStore, persistStore } from '../services/dataStore.js';
import { calculateBudgetLineMetrics, calculateProjectProgress, isTaskOverdue } from '../utils/calculations.js';

const router = express.Router();

/**
 * List all sites the authenticated user is permitted to access.
 * Partners only receive sites mapped in PartnerSiteMappings.
 */
router.get('/', authenticate, (req, res) => {
  const { city } = req.query;
  const dashboard = getFilteredDashboardData(req.user, { city });
  res.json({
    sites: dashboard.siteSummaries,
    roleContext: dashboard.roleContext,
  });
});

/**
 * Full site details with backend site-level access enforcement.
 * Returns 403 if a Partner or Site Staff requests an unauthorised site ID.
 */
router.get('/:id', authenticate, enforceSiteParamAccess('id'), (req, res) => {
  const store = getStore();
  const site = store.sites.find((s) => s.id === req.params.id);
  if (!site) {
    return res.status(404).json({ error: 'Site not found.' });
  }

  const projects = store.projects.filter((p) => p.siteId === site.id);
  const tasks = store.tasks
    .filter((t) => t.siteId === site.id)
    .map((t) => ({ ...t, isOverdue: isTaskOverdue(t) }));

  const hideFinancials = req.user.role === ROLES.SITE_STAFF;
  const budgetLines = hideFinancials
    ? []
    : store.budgetLines
        .filter((b) => b.siteId === site.id)
        .map((b) => ({ ...b, metrics: calculateBudgetLineMetrics(b) }));

  let fieldReports = store.fieldReports.filter((r) => r.siteId === site.id);
  let photographs = store.photographs.filter((p) => p.siteId === site.id);

  if (req.user.role === ROLES.PARTNER) {
    fieldReports = fieldReports.filter((r) => r.status === 'Approved');
    photographs = photographs.filter((p) => p.approved);
  }

  const mappings = store.partnerSiteMappings.filter(
    (m) => m.siteId === site.id && m.active
  );
  const partners = mappings
    .map((m) => {
      const partner = store.partners.find((p) => p.id === m.partnerId);
      if (!partner) return null;
      if (req.user.role === ROLES.PARTNER && partner.id !== req.user.partnerId) return null;
      return {
        id: partner.id,
        name: partner.name,
        type: partner.type,
        fundingScope: m.fundingScope,
      };
    })
    .filter(Boolean);

  const activityLogs = store.activityLogs
    .filter((l) => l.siteId === site.id)
    .slice(0, 20);

  return res.json({
    site,
    progress: calculateProjectProgress(tasks, store.settings?.progressMethod),
    projects,
    tasks,
    budgetLines,
    fieldReports,
    photographs,
    partners,
    activityLogs,
  });
});

/**
 * Allows nature:re Team to configure site stage, description, and coordinates.
 */
router.patch(
  '/:id',
  authenticate,
  requirePermission(PERMISSIONS.MANAGE_SITES),
  enforceSiteParamAccess('id'),
  (req, res) => {
    const store = getStore();
    const site = store.sites.find((s) => s.id === req.params.id);
    if (!site) {
      return res.status(404).json({ error: 'Site not found.' });
    }

    const previousValue = {
      stage: site.stage,
      description: site.description,
      coordinates: { ...site.coordinates },
    };

    const { stage, description, latitude, longitude } = req.body || {};
    if (typeof stage === 'string' && stage.trim()) site.stage = stage.trim();
    if (typeof description === 'string') site.description = description.trim();

    if (latitude !== undefined || longitude !== undefined) {
      const latNum = latitude === '' || latitude === null ? null : Number(latitude);
      const lngNum = longitude === '' || longitude === null ? null : Number(longitude);
      if (
        (latNum !== null && (!Number.isFinite(latNum) || latNum < -90 || latNum > 90)) ||
        (lngNum !== null && (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180))
      ) {
        return res.status(400).json({ error: 'Invalid latitude or longitude coordinates.' });
      }
      site.coordinates = {
        latitude: latNum,
        longitude: lngNum,
        configured: latNum !== null && lngNum !== null,
      };
    }

    persistStore();

    recordActivity({
      user: req.user,
      recordType: 'Site',
      recordId: site.id,
      action: 'UPDATE_SITE_CONFIG',
      previousValue,
      newValue: {
        stage: site.stage,
        description: site.description,
        coordinates: site.coordinates,
      },
      siteId: site.id,
    });

    return res.json({ site });
  }
);

export default router;
