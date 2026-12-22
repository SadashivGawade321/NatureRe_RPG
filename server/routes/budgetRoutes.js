/**
 * Phase 7: Full 33-Column Budget Management & Excel Import API.
 * Preserves combined Apr+May period, Direct vs Through Partnership separation,
 * and automatic formula columns (On calendar, Not on calendar, Spent so far).
 */
import express from 'express';
import crypto from 'crypto';
import { PERMISSIONS, ROLES } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { canUserAccessSite, getPermittedSiteIds } from '../services/accessService.js';
import { recordActivity } from '../services/auditService.js';
import { getStore, persistStore } from '../services/dataStore.js';
import { BUDGET_PERIODS, calculateBudgetLineMetrics } from '../utils/calculations.js';

const router = express.Router();

function sanitizePeriodMap(input = {}) {
  const result = {};
  BUDGET_PERIODS.forEach((key) => {
    const val = input[key];
    result[key] = val === null || val === undefined || val === '' ? 0 : Number(val);
    if (!Number.isFinite(result[key]) || result[key] < 0) result[key] = 0;
  });
  return result;
}

router.get('/', authenticate, (req, res) => {
  if (req.user.role === ROLES.SITE_STAFF) {
    return res.status(403).json({ error: 'Site Staff cannot access management budget records.' });
  }

  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(req.user));
  const { financialYear, siteId, fundingRoute, budgetHead, status, search } = req.query;

  let lines = store.budgetLines.filter((b) => permittedSites.has(b.siteId));

  if (financialYear && financialYear !== 'ALL') lines = lines.filter((b) => b.financialYear === financialYear);
  if (siteId && siteId !== 'ALL') lines = lines.filter((b) => b.siteId === siteId);
  if (fundingRoute && fundingRoute !== 'ALL') lines = lines.filter((b) => b.fundingRoute === fundingRoute);
  if (budgetHead && budgetHead !== 'ALL') lines = lines.filter((b) => b.budgetHead === budgetHead);
  if (status && status !== 'ALL') lines = lines.filter((b) => b.status === status);
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    lines = lines.filter(
      (b) =>
        b.item.toLowerCase().includes(q) ||
        (b.company || '').toLowerCase().includes(q) ||
        (b.budgetHead || '').toLowerCase().includes(q)
    );
  }

  const enriched = lines.map((line) => ({
    ...line,
    metrics: calculateBudgetLineMetrics(line),
  }));

  const totals = enriched.reduce(
    (acc, l) => {
      acc.annualBudget += l.metrics.annualBudget;
      acc.onCalendar += l.metrics.onCalendar;
      acc.notOnCalendar += l.metrics.notOnCalendar;
      acc.spentSoFar += l.metrics.spentSoFar;
      acc.remainingAgainstActual += l.metrics.remainingAgainstActual;
      return acc;
    },
    { annualBudget: 0, onCalendar: 0, notOnCalendar: 0, spentSoFar: 0, remainingAgainstActual: 0 }
  );
  totals.utilisationPct =
    totals.annualBudget > 0 ? Number(((totals.spentSoFar / totals.annualBudget) * 100).toFixed(1)) : 0;

  const financialYears = Array.from(new Set(store.budgetLines.map((b) => b.financialYear))).sort();
  const budgetHeads = Array.from(new Set(store.budgetLines.map((b) => b.budgetHead).filter(Boolean))).sort();

  return res.json({
    lines: enriched,
    totals,
    filterOptions: { financialYears, budgetHeads },
  });
});

router.post('/', authenticate, requirePermission(PERMISSIONS.MANAGE_BUDGETS), (req, res) => {
  const store = getStore();
  const body = req.body || {};

  if (!body.siteId || !body.item || !body.fundingRoute) {
    return res.status(400).json({ error: 'Funding route, siteId, and item are required.' });
  }
  if (!['Direct', 'Through Partnership'].includes(body.fundingRoute)) {
    return res.status(400).json({ error: 'Funding route must be Direct or Through Partnership.' });
  }

  const annualBudget = Number(body.annualBudget);
  if (!Number.isFinite(annualBudget) || annualBudget < 0) {
    return res.status(400).json({ error: 'Annual budget must be a valid non-negative number.' });
  }

  const site = store.sites.find((s) => s.id === body.siteId);
  if (!site) return res.status(400).json({ error: 'Invalid siteId.' });

  const line = {
    id: `bdg-${crypto.randomUUID().slice(0, 6)}`,
    financialYear: body.financialYear || 'FY 26-27',
    fundingRoute: body.fundingRoute,
    siteId: site.id,
    projectSiteLabel: site.name,
    budgetHead: (body.budgetHead || 'Restoration').trim(),
    item: body.item.trim(),
    company: (body.company || '').trim(),
    status: (body.status || 'Planned').trim(),
    annualBudget,
    plan: body.fundingRoute === 'Through Partnership' ? sanitizePeriodMap({}) : sanitizePeriodMap(body.plan),
    actual: body.fundingRoute === 'Through Partnership' ? sanitizePeriodMap({}) : sanitizePeriodMap(body.actual),
    woValuePrevFy:
      body.woValuePrevFy === '' || body.woValuePrevFy === null || body.woValuePrevFy === undefined
        ? null
        : Number(body.woValuePrevFy),
  };

  store.budgetLines.push(line);
  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'BudgetLine',
    recordId: line.id,
    action: 'CREATE_BUDGET_LINE',
    newValue: { item: line.item, annualBudget: line.annualBudget, fundingRoute: line.fundingRoute },
    siteId: line.siteId,
  });

  return res.status(201).json({ line: { ...line, metrics: calculateBudgetLineMetrics(line) } });
});

router.patch('/:id', authenticate, requirePermission(PERMISSIONS.MANAGE_BUDGETS), (req, res) => {
  const store = getStore();
  const line = store.budgetLines.find((b) => b.id === req.params.id);
  if (!line) return res.status(404).json({ error: 'Budget line not found.' });

  const body = req.body || {};
  const previousValue = {
    annualBudget: line.annualBudget,
    status: line.status,
    plan: { ...line.plan },
    actual: { ...line.actual },
  };

  if (body.fundingRoute && ['Direct', 'Through Partnership'].includes(body.fundingRoute)) {
    line.fundingRoute = body.fundingRoute;
  }
  if (body.budgetHead !== undefined) line.budgetHead = body.budgetHead;
  if (body.item !== undefined) line.item = body.item.trim();
  if (body.company !== undefined) line.company = body.company;
  if (body.status !== undefined) line.status = body.status;
  if (body.financialYear !== undefined) line.financialYear = body.financialYear;
  if (body.annualBudget !== undefined) {
    const num = Number(body.annualBudget);
    if (!Number.isFinite(num) || num < 0) {
      return res.status(400).json({ error: 'Invalid annualBudget numeric value.' });
    }
    line.annualBudget = num;
  }
  if (body.plan && line.fundingRoute === 'Direct') {
    line.plan = sanitizePeriodMap(body.plan);
  }
  if (body.actual && line.fundingRoute === 'Direct') {
    line.actual = sanitizePeriodMap(body.actual);
  }
  if (body.woValuePrevFy !== undefined) {
    line.woValuePrevFy = body.woValuePrevFy === '' || body.woValuePrevFy === null ? null : Number(body.woValuePrevFy);
  }

  const metrics = calculateBudgetLineMetrics(line);
  if (metrics.isOverspent) {
    store.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 6)}`,
      targetRoles: [ROLES.TOP_MANAGEMENT, ROLES.TEAM],
      siteId: line.siteId,
      type: 'BUDGET_VARIANCE',
      title: 'Budget Overrun Alert',
      message: `${line.item} (${line.projectSiteLabel}) spent ₹${metrics.spentSoFar.toLocaleString('en-IN')} vs annual ₹${metrics.annualBudget.toLocaleString('en-IN')}.`,
      linkPath: '/budgets',
      readByUserIds: [],
      createdAtIso: new Date().toISOString(),
    });
  }

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'BudgetLine',
    recordId: line.id,
    action: 'UPDATE_BUDGET_LINE',
    previousValue,
    newValue: { annualBudget: line.annualBudget, spentSoFar: metrics.spentSoFar },
    siteId: line.siteId,
  });

  return res.json({ line: { ...line, metrics } });
});

router.post('/import', authenticate, requirePermission(PERMISSIONS.MANAGE_BUDGETS), (req, res) => {
  const store = getStore();
  const {
    rows = [],
    financialYear = 'FY 26-27',
    targetSiteId = 'AUTO',
    duplicatePolicy = 'skip',
  } = req.body || {};

  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'No validated budget rows provided.' });
  }

  const explicitSite =
    targetSiteId && targetSiteId !== 'AUTO'
      ? store.sites.find((s) => s.id === targetSiteId)
      : null;
  if (targetSiteId && targetSiteId !== 'AUTO' && !explicitSite) {
    return res.status(400).json({ error: 'Selected Target Site was not found.' });
  }

  let importedCount = 0;
  let updatedCount = 0;
  let skippedDuplicates = 0;

  rows.forEach((r) => {
    const site =
      explicitSite ||
      store.sites.find((s) => s.id === r.siteId) ||
      store.sites.find((s) => s.name.toLowerCase() === String(r.projectSiteLabel || '').trim().toLowerCase()) ||
      store.sites[0];

    const existing = store.budgetLines.find(
      (b) =>
        b.siteId === site.id &&
        b.financialYear === financialYear &&
        b.item.toLowerCase() === String(r.item || '').trim().toLowerCase()
    );

    const fundingRoute = r.fundingRoute === 'Through Partnership' ? 'Through Partnership' : 'Direct';

    if (existing) {
      if (duplicatePolicy === 'update') {
        existing.fundingRoute = fundingRoute;
        if (r.budgetHead) existing.budgetHead = r.budgetHead;
        if (r.company) existing.company = r.company;
        if (r.status) existing.status = r.status;
        if (r.annualBudget !== undefined && r.annualBudget !== null) existing.annualBudget = Number(r.annualBudget);
        if (r.plan && fundingRoute === 'Direct') existing.plan = sanitizePeriodMap(r.plan);
        if (r.actual && fundingRoute === 'Direct') existing.actual = sanitizePeriodMap(r.actual);
        if (r.woValuePrevFy !== undefined && r.woValuePrevFy !== null) existing.woValuePrevFy = r.woValuePrevFy;
        updatedCount += 1;
      } else {
        skippedDuplicates += 1;
      }
      return;
    }

    store.budgetLines.push({
      id: `bdg-${crypto.randomUUID().slice(0, 6)}`,
      financialYear,
      fundingRoute,
      siteId: site.id,
      projectSiteLabel: explicitSite ? explicitSite.name : (r.projectSiteLabel || site.name),
      budgetHead: r.budgetHead || 'Restoration',
      item: String(r.item).trim(),
      company: r.company || '',
      status: r.status || '',
      annualBudget: Number(r.annualBudget || 0),
      plan: fundingRoute === 'Through Partnership' ? sanitizePeriodMap({}) : sanitizePeriodMap(r.plan),
      actual: fundingRoute === 'Through Partnership' ? sanitizePeriodMap({}) : sanitizePeriodMap(r.actual),
      woValuePrevFy: r.woValuePrevFy ?? null,
    });
    importedCount += 1;
  });

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'BudgetImport',
    recordId: `bdg-imp-${Date.now()}`,
    action: 'IMPORT_BUDGET_WORKBOOK',
    newValue: { importedCount, updatedCount, skippedDuplicates, financialYear, targetSiteId, duplicatePolicy },
    siteId: explicitSite?.id || null,
  });

  return res.json({ importedCount, updatedCount, skippedDuplicates });
});

export default router;
