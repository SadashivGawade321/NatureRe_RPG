import express from 'express';
import { PERMISSIONS } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { getPermittedSiteIds } from '../services/accessService.js';
import { recordActivity } from '../services/auditService.js';
import { getStore, persistStore } from '../services/dataStore.js';
import { PROGRESS_METHODS } from '../utils/calculations.js';

const router = express.Router();

router.get('/audit-logs', authenticate, requirePermission(PERMISSIONS.VIEW_AUDIT_LOGS), (req, res) => {
  const store = getStore();
  const permitted = new Set(getPermittedSiteIds(req.user));
  const logs = store.activityLogs.filter((l) => !l.siteId || permitted.has(l.siteId));
  res.json({ logs });
});

router.get('/settings', authenticate, (_req, res) => {
  const store = getStore();
  res.json({ settings: store.settings });
});

router.patch(
  '/settings',
  authenticate,
  requirePermission(PERMISSIONS.CONFIGURE_SETTINGS),
  (req, res) => {
    const store = getStore();
    const { progressMethod } = req.body || {};
    const validMethods = Object.values(PROGRESS_METHODS);

    if (progressMethod && !validMethods.includes(progressMethod)) {
      return res.status(400).json({ error: 'Invalid progress calculation method.' });
    }

    const previousValue = { ...store.settings };
    if (progressMethod) {
      store.settings.progressMethod = progressMethod;
    }

    persistStore();

    recordActivity({
      user: req.user,
      recordType: 'Settings',
      recordId: 'global-settings',
      action: 'UPDATE_PROGRESS_METHODOLOGY',
      previousValue,
      newValue: { ...store.settings },
    });

    return res.json({ settings: store.settings });
  }
);

export default router;
