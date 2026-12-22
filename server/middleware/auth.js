/**
 * JWT authentication, role authorisation, and backend site-level access enforcement middleware.
 */
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { hasPermission } from '../config/roles.js';
import { getStore } from '../services/dataStore.js';
import { canUserAccessSite } from '../services/accessService.js';

export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const store = getStore();
    const user = store.users.find((u) => u.id === decoded.sub && u.active);
    if (!user) {
      return res.status(401).json({ error: 'User account not found or deactivated.' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user || !hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        error: 'Access denied. Your role does not have permission for this action.',
      });
    }
    return next();
  };
}

export function enforceSiteParamAccess(paramName = 'siteId') {
  return (req, res, next) => {
    const siteId = req.params[paramName] || req.query[paramName];
    if (!siteId) return next();

    if (!canUserAccessSite(req.user, siteId)) {
      return res.status(403).json({
        error: `Access denied for site "${siteId}". You are not authorised to view this site.`,
      });
    }
    return next();
  };
}
