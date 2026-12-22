import express from 'express';
import crypto from 'crypto';
import { PERMISSIONS, ROLES } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { getPermittedSiteIds } from '../services/accessService.js';
import { recordActivity } from '../services/auditService.js';
import { getStore, persistStore } from '../services/dataStore.js';

const router = express.Router();

function isNotificationVisibleToUser(notif, user, permittedSites) {
  if (Array.isArray(notif.targetUserIds) && notif.targetUserIds.length > 0) {
    return notif.targetUserIds.includes(user.id);
  }
  const roleMatch = Array.isArray(notif.targetRoles) && notif.targetRoles.includes(user.role);
  const siteMatch = !notif.siteId || permittedSites.has(notif.siteId);
  return roleMatch && siteMatch;
}

router.get('/', authenticate, (req, res) => {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(req.user));

  const notifications = store.notifications
    .filter((n) => isNotificationVisibleToUser(n, req.user, permittedSites))
    .map((n) => ({
      ...n,
      read: Array.isArray(n.readByUserIds) && n.readByUserIds.includes(req.user.id),
    }));

  const sentNotifications =
    req.user.role === ROLES.TEAM
      ? store.notifications.filter((n) => n.createdByUserId === req.user.id || n.type === 'TEAM_ANNOUNCEMENT')
      : [];

  const unreadCount = notifications.filter((n) => !n.read).length;
  res.json({ notifications, sentNotifications, unreadCount });
});

router.post('/', authenticate, requirePermission(PERMISSIONS.MANAGE_TEAM_ACCESS), (req, res) => {
  const store = getStore();
  const {
    title,
    message,
    targetMode = 'SPECIFIC_USERS',
    targetUserIds = [],
    targetRoles = [],
    siteId = '',
    linkPath = '/field-operations',
  } = req.body || {};

  if (!title || !title.trim() || !message || !message.trim()) {
    return res.status(400).json({ error: 'Notification title and message are required.' });
  }

  let resolvedUserIds = [];
  let resolvedRoles = [];
  let recipientSummary = '';

  if (targetMode === 'ALL') {
    resolvedUserIds = [];
    resolvedRoles = Object.values(ROLES);
    recipientSummary =
      'All Users (All Ground Staff, nature:re Team, Top Management & Partners across all sites)';
  } else if (targetMode === 'SPECIFIC_USERS') {
    const idList = Array.isArray(targetUserIds) ? targetUserIds : targetUserIds ? [targetUserIds] : [];
    const validUsers = store.users.filter((u) => idList.includes(u.id) && u.active);
    if (validUsers.length === 0) {
      return res.status(400).json({ error: 'Select at least one active staff/user recipient.' });
    }
    resolvedUserIds = validUsers.map((u) => u.id);
    resolvedRoles = Array.from(new Set(validUsers.map((u) => u.role)));
    recipientSummary = validUsers.map((u) => `${u.name} (${u.email})`).join(', ');
  } else {
    const validRoles = Array.isArray(targetRoles)
      ? targetRoles.filter((r) => Object.values(ROLES).includes(r))
      : [];
    if (validRoles.length === 0) {
      return res.status(400).json({ error: 'Select at least one target role.' });
    }
    resolvedRoles = validRoles;
    const siteObj = siteId && siteId !== 'ALL' ? store.sites.find((s) => s.id === siteId) : null;
    recipientSummary = `${validRoles.join(', ')}${siteObj ? ` · ${siteObj.name}` : ' · All Sites'}`;
  }

  const notif = {
    id: `notif-${crypto.randomUUID().slice(0, 6)}`,
    targetUserIds: resolvedUserIds,
    targetRoles: resolvedRoles,
    siteId: targetMode === 'ALL' ? null : siteId && siteId !== 'ALL' ? siteId : null,
    type: 'TEAM_ANNOUNCEMENT',
    title: title.trim(),
    message: message.trim(),
    linkPath: linkPath || '/',
    createdByUserId: req.user.id,
    createdByName: req.user.name,
    recipientSummary,
    readByUserIds: [],
    createdAtIso: new Date().toISOString(),
  };

  store.notifications.unshift(notif);
  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'Notification',
    recordId: notif.id,
    action: 'CREATE_NOTIFICATION',
    newValue: {
      title: notif.title,
      recipientSummary,
      targetUserCount: resolvedUserIds.length,
    },
    siteId: notif.siteId,
  });

  return res.status(201).json({ notification: notif });
});

router.patch('/:id/read', authenticate, (req, res) => {
  const store = getStore();
  const notif = store.notifications.find((n) => n.id === req.params.id);
  if (!notif) {
    return res.status(404).json({ error: 'Notification not found.' });
  }

  if (!notif.readByUserIds.includes(req.user.id)) {
    notif.readByUserIds.push(req.user.id);
    persistStore();
  }
  return res.json({ ok: true });
});

router.post('/mark-all-read', authenticate, (req, res) => {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(req.user));

  store.notifications.forEach((n) => {
    if (isNotificationVisibleToUser(n, req.user, permittedSites) && !n.readByUserIds.includes(req.user.id)) {
      n.readByUserIds.push(req.user.id);
    }
  });

  persistStore();
  return res.json({ ok: true });
});

export default router;
