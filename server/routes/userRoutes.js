/**
 * Team & Staff Access Management API.
 * Allows nature:re Team to create single or multiple Site Staff / Partner / Team accounts,
 * assign sites or partner organisations, generate emails & temporary passwords, and reset credentials.
 */
import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { PERMISSIONS, ROLES, ROLE_LABELS } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { getPermittedSiteIds } from '../services/accessService.js';
import { recordActivity } from '../services/auditService.js';
import { getStore, persistStore } from '../services/dataStore.js';

const router = express.Router();

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let randomPart = '';
  const bytes = crypto.randomBytes(8);
  for (let i = 0; i < 8; i += 1) {
    randomPart += chars[bytes[i] % chars.length];
  }
  return `NRU-${randomPart}!`;
}

function suggestEmail(name, existingUsers) {
  const slug = String(name || 'staff')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('.') || 'staff';
  let candidate = `${slug}@naturere-urban.org`;
  let counter = 2;
  while (existingUsers.some((u) => u.email.toLowerCase() === candidate)) {
    candidate = `${slug}${counter}@naturere-urban.org`;
    counter += 1;
  }
  return candidate;
}

function formatSafeUser(user) {
  const store = getStore();
  const permittedSiteIds = getPermittedSiteIds(user);
  const assignedSites = store.sites
    .filter((s) => permittedSiteIds.includes(s.id))
    .map((s) => ({ id: s.id, name: s.name, city: s.city, code: s.code }));
  const partner = user.partnerId
    ? store.partners.find((p) => p.id === user.partnerId) || null
    : null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role] || user.role,
    title: user.title || '',
    assignedSiteIds: permittedSiteIds,
    assignedSites,
    partnerId: user.partnerId || null,
    partnerName: partner ? partner.name : null,
    active: Boolean(user.active),
    isTeamCreated: Boolean(user.isTeamCreated),
    createdAt: user.createdAt || null,
  };
}

function buildEmailOnboardingDraft(userObj, plainPassword, assignedSites) {
  const siteListText =
    assignedSites.length > 0
      ? assignedSites.map((s) => `- ${s.name} (${s.city})`).join('\n')
      : '- All permitted programme sites';

  const subject = `Nature:re Urban Portal Access — ${ROLE_LABELS[userObj.role] || userObj.role}`;
  const body = [
    `Hello ${userObj.name},`,
    '',
    'Your account for the RPG Foundation — Nature:re Urban Green Corridor Platform has been created.',
    '',
    `Role: ${ROLE_LABELS[userObj.role] || userObj.role}`,
    `Login Email: ${userObj.email}`,
    `Temporary Password: ${plainPassword}`,
    '',
    'Assigned Site(s):',
    siteListText,
    '',
    'Please sign in at the Nature:re Urban portal using these credentials.',
    '',
    'Regards,',
    'nature:re Team',
  ].join('\n');

  return { subject, body };
}

router.get('/', authenticate, requirePermission(PERMISSIONS.VIEW_TEAM_ACCESS), (_req, res) => {
  const store = getStore();
  res.json({
    users: store.users.map(formatSafeUser),
    sites: store.sites.map((s) => ({ id: s.id, name: s.name, city: s.city, code: s.code })),
    partners: store.partners.map((p) => ({ id: p.id, name: p.name, type: p.type, active: p.active })),
  });
});

function createUserRecord(store, input, actor) {
  const name = String(input.name || '').trim();
  if (!name) {
    return { error: 'Staff / user name is required.' };
  }

  const role = Object.values(ROLES).includes(input.role) ? input.role : ROLES.SITE_STAFF;
  const email = input.email && String(input.email).trim()
    ? String(input.email).trim().toLowerCase()
    : suggestEmail(name, store.users);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: `Invalid email address "${email}".` };
  }

  if (store.users.some((u) => u.email.toLowerCase() === email)) {
    return { error: `Email "${email}" already exists in the system.` };
  }

  const plainPassword =
    input.password && String(input.password).trim().length >= 6
      ? String(input.password).trim()
      : generateTempPassword();

  let assignedSiteIds = [];
  let partnerId = null;

  if (role === ROLES.TOP_MANAGEMENT || role === ROLES.TEAM) {
    assignedSiteIds = store.sites.map((s) => s.id);
  } else if (role === ROLES.PARTNER) {
    if (!input.partnerId) {
      return { error: `Partner organisation is required for partner login "${name}".` };
    }
    const partner = store.partners.find((p) => p.id === input.partnerId);
    if (!partner) {
      return { error: `Selected partner organisation was not found for "${name}".` };
    }
    partnerId = partner.id;
    assignedSiteIds = store.partnerSiteMappings
      .filter((m) => m.partnerId === partner.id && m.active)
      .map((m) => m.siteId);
  } else {
    // SITE_STAFF
    const validSiteSet = new Set(store.sites.map((s) => s.id));
    assignedSiteIds = Array.isArray(input.assignedSiteIds)
      ? input.assignedSiteIds.filter((id) => validSiteSet.has(id))
      : [];
    if (assignedSiteIds.length === 0) {
      return { error: `Please assign at least one site for ground staff "${name}".` };
    }
  }

  const newUser = {
    id: `usr-${crypto.randomUUID().slice(0, 6)}`,
    name,
    email,
    passwordHash: bcrypt.hashSync(plainPassword, 10),
    role,
    title:
      String(input.title || '').trim() ||
      (role === ROLES.SITE_STAFF ? 'Ground Field Staff' : ROLE_LABELS[role]),
    assignedSiteIds,
    partnerId,
    active: true,
    isTeamCreated: true,
    createdAt: new Date().toISOString(),
  };

  store.users.push(newUser);

  recordActivity({
    user: actor,
    recordType: 'UserAccount',
    recordId: newUser.id,
    action: 'CREATE_USER_ACCOUNT',
    newValue: {
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      assignedSiteIds: newUser.assignedSiteIds,
      partnerId: newUser.partnerId,
    },
    siteId: assignedSiteIds.length === 1 ? assignedSiteIds[0] : null,
  });

  const safe = formatSafeUser(newUser);
  return {
    user: safe,
    credential: {
      id: safe.id,
      name: safe.name,
      email: safe.email,
      password: plainPassword,
      role: safe.role,
      roleLabel: safe.roleLabel,
      assignedSites: safe.assignedSites,
      emailDraft: buildEmailOnboardingDraft(safe, plainPassword, safe.assignedSites),
    },
  };
}

router.post('/', authenticate, requirePermission(PERMISSIONS.MANAGE_TEAM_ACCESS), (req, res) => {
  const store = getStore();
  const result = createUserRecord(store, req.body || {}, req.user);
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  persistStore();
  return res.status(201).json(result);
});

router.post('/bulk', authenticate, requirePermission(PERMISSIONS.MANAGE_TEAM_ACCESS), (req, res) => {
  const store = getStore();
  const { entries = [] } = req.body || {};
  if (!Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ error: 'Provide at least one staff entry.' });
  }

  const created = [];
  const errors = [];

  entries.forEach((entry, idx) => {
    const result = createUserRecord(store, entry, req.user);
    if (result.error) {
      errors.push({ row: idx + 1, name: entry.name || '(blank)', error: result.error });
    } else {
      created.push(result);
    }
  });

  if (created.length > 0) {
    persistStore();
  }

  return res.status(created.length > 0 ? 201 : 400).json({
    createdCount: created.length,
    errorCount: errors.length,
    created,
    errors,
  });
});

router.patch('/:id', authenticate, requirePermission(PERMISSIONS.MANAGE_TEAM_ACCESS), (req, res) => {
  const store = getStore();
  const target = store.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'User account not found.' });

  const { name, title, role, assignedSiteIds, partnerId, active } = req.body || {};

  if (target.id === req.user.id && active === false) {
    return res.status(400).json({ error: 'You cannot deactivate your own active session account.' });
  }

  const previousValue = {
    name: target.name,
    role: target.role,
    assignedSiteIds: [...(target.assignedSiteIds || [])],
    partnerId: target.partnerId,
    active: target.active,
  };

  if (typeof name === 'string' && name.trim()) target.name = name.trim();
  if (typeof title === 'string') target.title = title.trim();
  if (role && Object.values(ROLES).includes(role)) target.role = role;
  if (typeof active === 'boolean') target.active = active;

  if (target.role === ROLES.SITE_STAFF && Array.isArray(assignedSiteIds)) {
    const validSiteSet = new Set(store.sites.map((s) => s.id));
    const filtered = assignedSiteIds.filter((id) => validSiteSet.has(id));
    if (filtered.length === 0) {
      return res.status(400).json({ error: 'Ground staff must have at least one assigned site.' });
    }
    target.assignedSiteIds = filtered;
    target.partnerId = null;
  } else if (target.role === ROLES.PARTNER && partnerId !== undefined) {
    const partner = store.partners.find((p) => p.id === partnerId);
    if (!partner) return res.status(400).json({ error: 'Selected partner organisation not found.' });
    target.partnerId = partner.id;
    target.assignedSiteIds = store.partnerSiteMappings
      .filter((m) => m.partnerId === partner.id && m.active)
      .map((m) => m.siteId);
  } else if (target.role === ROLES.TOP_MANAGEMENT || target.role === ROLES.TEAM) {
    target.assignedSiteIds = store.sites.map((s) => s.id);
    target.partnerId = null;
  }

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'UserAccount',
    recordId: target.id,
    action: 'UPDATE_USER_ACCESS',
    previousValue,
    newValue: {
      name: target.name,
      role: target.role,
      assignedSiteIds: target.assignedSiteIds,
      partnerId: target.partnerId,
      active: target.active,
    },
  });

  return res.json({ user: formatSafeUser(target) });
});

router.post(
  '/:id/reset-password',
  authenticate,
  requirePermission(PERMISSIONS.MANAGE_TEAM_ACCESS),
  (req, res) => {
    const store = getStore();
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) return res.status(404).json({ error: 'User account not found.' });

    const { password } = req.body || {};
    const nextPassword =
      password && String(password).trim().length >= 6
        ? String(password).trim()
        : generateTempPassword();

    target.passwordHash = bcrypt.hashSync(nextPassword, 10);
    persistStore();

    recordActivity({
      user: req.user,
      recordType: 'UserAccount',
      recordId: target.id,
      action: 'RESET_USER_PASSWORD',
      newValue: { email: target.email, resetAt: new Date().toISOString() },
    });

    const safe = formatSafeUser(target);
    return res.json({
      credential: {
        id: safe.id,
        name: safe.name,
        email: safe.email,
        password: nextPassword,
        role: safe.role,
        roleLabel: safe.roleLabel,
        assignedSites: safe.assignedSites,
        emailDraft: buildEmailOnboardingDraft(safe, nextPassword, safe.assignedSites),
      },
    });
  }
);

export default router;
