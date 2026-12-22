import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../config/roles.js';
import { authenticate } from '../middleware/auth.js';
import { getPermittedSiteIds } from '../services/accessService.js';
import { recordActivity } from '../services/auditService.js';
import { getStore } from '../services/dataStore.js';

const router = express.Router();

function sanitizeUser(user) {
  const store = getStore();
  const permittedSiteIds = getPermittedSiteIds(user);
  const partner = user.partnerId
    ? store.partners.find((p) => p.id === user.partnerId) || null
    : null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role],
    title: user.title,
    partnerId: user.partnerId,
    partnerName: partner ? partner.name : null,
    permittedSiteIds,
    permissions: ROLE_PERMISSIONS[user.role] || [],
  };
}

/**
 * Returns fictional demo accounts metadata for easy prototype sign-in testing.
 */
router.get('/demo-accounts', (_req, res) => {
  const store = getStore();
  const accounts = store.users
    .filter((u) => !u.isTeamCreated && u.active)
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      roleLabel: ROLE_LABELS[u.role],
      title: u.title,
      permittedSiteIds: getPermittedSiteIds(u),
    }));
  res.json({ accounts });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const store = getStore();
  const user = store.users.find(
    (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
  );

  if (!user || !user.active || !bcrypt.compareSync(String(password), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  recordActivity({
    user,
    recordType: 'Session',
    recordId: user.id,
    action: 'USER_LOGIN',
    newValue: { role: user.role },
  });

  return res.json({
    token,
    user: sanitizeUser(user),
  });
});

router.get('/me', authenticate, (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

router.post('/logout', authenticate, (req, res) => {
  recordActivity({
    user: req.user,
    recordType: 'Session',
    recordId: req.user.id,
    action: 'USER_LOGOUT',
  });
  return res.json({ ok: true });
});

export default router;
