/**
 * Phases 3 & 4: Field Operations, Photograph Metadata, Offline Sync Idempotency & Conflict Resolution,
 * and Team Review Queue API.
 */
import express from 'express';
import crypto from 'crypto';
import { PERMISSIONS, ROLES } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { canUserAccessSite, getPermittedSiteIds } from '../services/accessService.js';
import { recordActivity } from '../services/auditService.js';
import { getStore, persistStore } from '../services/dataStore.js';

const router = express.Router();

const VALID_TYPES = ['WORK_COMPLETION', 'PLANT_LOSS', 'MAINTENANCE', 'SITE_ISSUE'];

function enrichReport(report) {
  const store = getStore();
  const site = store.sites.find((s) => s.id === report.siteId);
  const photos = store.photographs.filter((p) => (report.photoIds || []).includes(p.id));
  return {
    ...report,
    siteName: site?.name || report.siteId,
    city: site?.city || '',
    photos,
  };
}

/**
 * List field reports filtered by role and site permissions.
 */
router.get('/reports', authenticate, (req, res) => {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(req.user));
  const { siteId, type, status } = req.query;

  let reports = store.fieldReports.filter((r) => permittedSites.has(r.siteId));

  if (req.user.role === ROLES.PARTNER) {
    reports = reports.filter((r) => r.status === 'Approved');
  }

  if (siteId && siteId !== 'ALL') reports = reports.filter((r) => r.siteId === siteId);
  if (type && type !== 'ALL') reports = reports.filter((r) => r.type === type);
  if (status && status !== 'ALL') reports = reports.filter((r) => r.status === status);

  res.json({
    reports: reports.map(enrichReport),
  });
});

/**
 * List photographs filtered by site access & Partner approval visibility.
 */
router.get('/photos', authenticate, (req, res) => {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(req.user));
  const { siteId } = req.query;

  let photos = store.photographs.filter((p) => permittedSites.has(p.siteId));
  if (req.user.role === ROLES.PARTNER) {
    photos = photos.filter((p) => p.approved);
  }
  if (siteId && siteId !== 'ALL') {
    photos = photos.filter((p) => p.siteId === siteId);
  }

  const enriched = photos.map((p) => {
    const site = store.sites.find((s) => s.id === p.siteId);
    return { ...p, siteName: site?.name || p.siteId };
  });

  res.json({ photos: enriched });
});

/**
 * Create or sync a field report (supports offline clientRecordId idempotency & photograph metadata).
 */
router.post('/reports', authenticate, (req, res) => {
  const store = getStore();
  if (![ROLES.TEAM, ROLES.SITE_STAFF].includes(req.user.role)) {
    return res.status(403).json({ error: 'Only Site Staff and nature:re Team can submit field reports.' });
  }

  const body = req.body || {};
  if (!VALID_TYPES.includes(body.type) || !body.siteId || !body.title) {
    return res.status(400).json({ error: 'Report type, siteId, and title are required.' });
  }

  if (!canUserAccessSite(req.user, body.siteId)) {
    return res.status(403).json({ error: 'You are not authorised to submit reports for this site.' });
  }

  if (body.type === 'PLANT_LOSS' && (body.quantity === undefined || body.quantity === null || Number(body.quantity) <= 0)) {
    return res.status(400).json({ error: 'Plant Loss reports must specify a positive number of affected plants.' });
  }

  // Idempotency / duplicate prevention for offline sync retries
  if (body.clientRecordId) {
    const existing = store.fieldReports.find((r) => r.clientRecordId === body.clientRecordId);
    if (existing) {
      // Conflict detection: if client edited an older version after server updated it
      if (body.baseVersion && existing.version && body.baseVersion < existing.version) {
        return res.status(409).json({
          error: 'Sync conflict detected: this record was updated on the server after your offline edit.',
          conflict: {
            serverRecord: enrichReport(existing),
            clientPayload: body,
          },
        });
      }
      return res.json({
        report: enrichReport(existing),
        acknowledgement: {
          duplicatePrevented: true,
          syncedAt: new Date().toISOString(),
          serverId: existing.id,
        },
      });
    }
  }

  const reportId = `fr-${crypto.randomUUID().slice(0, 6)}`;
  const photoIds = [];

  if (Array.isArray(body.photos)) {
    body.photos.forEach((pho) => {
      const hasGps =
        pho.latitude !== null &&
        pho.latitude !== undefined &&
        pho.longitude !== null &&
        pho.longitude !== undefined;
      const photoId = `pho-${crypto.randomUUID().slice(0, 6)}`;
      store.photographs.unshift({
        id: photoId,
        siteId: body.siteId,
        reportId,
        staffId: req.user.id,
        staffName: req.user.name,
        capturedAt: pho.capturedAt || new Date().toISOString(),
        latitude: hasGps ? Number(pho.latitude) : null,
        longitude: hasGps ? Number(pho.longitude) : null,
        locationStatus: hasGps ? 'GPS_CAPTURED' : 'GPS_UNAVAILABLE',
        storageRef: pho.dataUrl || pho.storageRef || 'local-upload://photo.jpg',
        caption: pho.caption || body.title,
        approved: false,
        uploadStatus: 'Synced',
      });
      photoIds.push(photoId);
    });
  }

  const report = {
    id: reportId,
    clientRecordId: body.clientRecordId || `srv-${crypto.randomUUID().slice(0, 8)}`,
    version: 1,
    type: body.type,
    siteId: body.siteId,
    projectId: body.projectId || null,
    taskId: body.taskId || null,
    title: body.title.trim(),
    description: (body.description || '').trim(),
    category: body.category || 'General',
    severity: body.severity || 'Low',
    quantity: body.quantity !== undefined && body.quantity !== '' ? Number(body.quantity) : null,
    workHours: body.workHours !== undefined && body.workHours !== '' ? Number(body.workHours) : null,
    speciesName: (body.speciesName || '').trim(),
    locationWithinSite: (body.locationWithinSite || '').trim(),
    followUpAction: (body.followUpAction || '').trim(),
    assignedTeam: (body.assignedTeam || '').trim(),
    observedAt: body.observedAt || new Date().toISOString(),
    status: 'Submitted',
    syncStatus: 'Synced',
    submittedByUserId: req.user.id,
    submittedByName: req.user.name,
    reviewedByName: null,
    reviewNotes: '',
    photoIds,
    reviewHistory: [],
  };

  store.fieldReports.unshift(report);

  // Create notification for nature:re Team
  const site = store.sites.find((s) => s.id === body.siteId);
  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 6)}`,
    targetRoles: [ROLES.TEAM],
    siteId: body.siteId,
    type: body.type === 'PLANT_LOSS' ? 'PLANT_LOSS_REPORTED' : 'FIELD_REPORT_SUBMITTED',
    title: `${body.type.replace('_', ' ')} Submitted`,
    message: `${req.user.name} submitted "${report.title}" at ${site?.name || body.siteId}.`,
    linkPath: '/field-operations',
    readByUserIds: [],
    createdAtIso: new Date().toISOString(),
  });

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'FieldReport',
    recordId: report.id,
    action: `SUBMIT_${body.type}`,
    newValue: { title: report.title, photoCount: photoIds.length },
    siteId: report.siteId,
    projectId: report.projectId,
  });

  return res.status(201).json({
    report: enrichReport(report),
    acknowledgement: {
      duplicatePrevented: false,
      syncedAt: new Date().toISOString(),
      serverId: report.id,
    },
  });
});

/**
 * Edit own entry (Site Staff when Draft/Submitted/Correction Required, or Team anytime) with conflict detection.
 */
router.patch('/reports/:id', authenticate, (req, res) => {
  const store = getStore();
  const report = store.fieldReports.find((r) => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: 'Field report not found.' });

  const isTeam = req.user.role === ROLES.TEAM;
  const isOwner = req.user.role === ROLES.SITE_STAFF && report.submittedByUserId === req.user.id;
  if (!isTeam && !isOwner) {
    return res.status(403).json({ error: 'You can only edit your own permitted field reports.' });
  }

  if (isOwner && ['Approved', 'Rejected'].includes(report.status)) {
    return res.status(403).json({ error: `Cannot edit a report that is already ${report.status}.` });
  }

  const body = req.body || {};
  if (body.expectedVersion && report.version && body.expectedVersion !== report.version && !body.forceResolve) {
    return res.status(409).json({
      error: 'Conflict detected: report was modified elsewhere.',
      conflict: {
        serverRecord: enrichReport(report),
        clientPayload: body,
      },
    });
  }

  const previousValue = {
    title: report.title,
    description: report.description,
    status: report.status,
    version: report.version || 1,
  };

  if (body.title !== undefined) report.title = body.title.trim();
  if (body.description !== undefined) report.description = body.description.trim();
  if (body.category !== undefined) report.category = body.category;
  if (body.severity !== undefined) report.severity = body.severity;
  if (body.quantity !== undefined) report.quantity = body.quantity === '' ? null : Number(body.quantity);
  if (body.followUpAction !== undefined) report.followUpAction = body.followUpAction;
  if (report.status === 'Correction Required') {
    report.status = 'Submitted';
  }
  report.version = (report.version || 1) + 1;

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'FieldReport',
    recordId: report.id,
    action: body.forceResolve ? 'RESOLVE_SYNC_CONFLICT' : 'UPDATE_FIELD_REPORT',
    previousValue,
    newValue: { title: report.title, status: report.status, version: report.version },
    siteId: report.siteId,
    projectId: report.projectId,
  });

  return res.json({ report: enrichReport(report) });
});

/**
 * Team Review Queue: Approve, Reject, or Request Correction on a Field Report.
 */
router.post('/reports/:id/review', authenticate, requirePermission(PERMISSIONS.REVIEW_SUBMISSIONS), (req, res) => {
  const store = getStore();
  const report = store.fieldReports.find((r) => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: 'Field report not found.' });

  const { decision, reviewNotes = '' } = req.body || {};
  if (!['Approved', 'Rejected', 'Correction Required', 'Under Review'].includes(decision)) {
    return res.status(400).json({ error: 'Invalid review decision.' });
  }

  const prevStatus = report.status;
  report.status = decision;
  report.reviewedByName = req.user.name;
  report.reviewNotes = reviewNotes;
  report.version = (report.version || 1) + 1;
  report.reviewHistory = report.reviewHistory || [];
  report.reviewHistory.push({
    decision,
    reviewer: req.user.name,
    notes: reviewNotes,
    timestamp: new Date().toISOString(),
  });

  // Approve/unapprove attached photos consistently
  if (decision === 'Approved') {
    store.photographs.forEach((p) => {
      if ((report.photoIds || []).includes(p.id)) p.approved = true;
    });
  } else if (decision === 'Rejected') {
    store.photographs.forEach((p) => {
      if ((report.photoIds || []).includes(p.id)) p.approved = false;
    });
  }

  if (decision === 'Correction Required') {
    store.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 6)}`,
      targetRoles: [ROLES.SITE_STAFF],
      siteId: report.siteId,
      type: 'CORRECTION_REQUESTED',
      title: 'Correction Requested on Field Report',
      message: `${req.user.name} requested corrections on "${report.title}": ${reviewNotes || 'Please update details.'}`,
      linkPath: '/field-operations',
      readByUserIds: [],
      createdAtIso: new Date().toISOString(),
    });
  }

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'FieldReport',
    recordId: report.id,
    action: `REVIEW_FIELD_REPORT_${decision.toUpperCase().replace(/\s+/g, '_')}`,
    previousValue: { status: prevStatus },
    newValue: { status: decision, reviewNotes },
    siteId: report.siteId,
    projectId: report.projectId,
  });

  return res.json({ report: enrichReport(report) });
});

export default router;
