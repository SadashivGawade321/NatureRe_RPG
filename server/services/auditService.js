/**
 * Audit trail recorder. Appends immutable activity log entries whenever records change.
 */
import crypto from 'crypto';
import { getStore, persistStore } from './dataStore.js';

export function recordActivity({
  user,
  recordType,
  recordId,
  action,
  previousValue = null,
  newValue = null,
  siteId = null,
  projectId = null,
}) {
  const store = getStore();
  const entry = {
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    userId: user?.id || 'system',
    userName: user?.name || 'System',
    userRole: user?.role || 'SYSTEM',
    recordType,
    recordId,
    action,
    previousValue,
    newValue,
    siteId,
    projectId,
    timestamp: new Date().toISOString(),
  };

  store.activityLogs.unshift(entry);
  persistStore();
  return entry;
}
