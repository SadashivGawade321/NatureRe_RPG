/**
 * Phase 8: 12 Structured Reports Endpoint with Role & Partner Site Isolation.
 */
import express from 'express';
import { PERMISSIONS, ROLES } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { getPermittedSiteIds } from '../services/accessService.js';
import { getFilteredDashboardData } from '../services/dashboardService.js';
import { getStore } from '../services/dataStore.js';
import { BUDGET_PERIODS, BUDGET_PERIOD_LABELS, calculateBudgetLineMetrics, isTaskOverdue } from '../utils/calculations.js';

const router = express.Router();

router.get('/:reportType', authenticate, requirePermission(PERMISSIONS.EXPORT_REPORTS), (req, res) => {
  const { reportType } = req.params;
  const { city, siteId, projectId, financialYear, fundingRoute, taskStatus, reportStatus, dateFrom, dateTo } =
    req.query;

  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(req.user));

  let visibleSites = store.sites.filter((s) => permittedSites.has(s.id));
  if (city && city !== 'ALL') visibleSites = visibleSites.filter((s) => s.city === city);
  if (siteId && siteId !== 'ALL') visibleSites = visibleSites.filter((s) => s.id === siteId);
  const visibleSiteIds = new Set(visibleSites.map((s) => s.id));

  const siteNameOf = (id) => store.sites.find((s) => s.id === id)?.name || id;
  const cityOf = (id) => store.sites.find((s) => s.id === id)?.city || '';

  const filterTasks = () => {
    let tasks = store.tasks
      .filter((t) => visibleSiteIds.has(t.siteId))
      .map((t) => ({ ...t, siteName: siteNameOf(t.siteId), city: cityOf(t.siteId), isOverdue: isTaskOverdue(t) }));
    if (projectId && projectId !== 'ALL') tasks = tasks.filter((t) => t.projectId === projectId);
    if (taskStatus && taskStatus !== 'ALL') tasks = tasks.filter((t) => t.status === taskStatus);
    return tasks;
  };

  const filterReports = (types = null) => {
    let reps = store.fieldReports
      .filter((r) => visibleSiteIds.has(r.siteId))
      .map((r) => ({ ...r, siteName: siteNameOf(r.siteId), city: cityOf(r.siteId) }));
    if (req.user.role === ROLES.PARTNER) reps = reps.filter((r) => r.status === 'Approved');
    if (types) reps = reps.filter((r) => types.includes(r.type));
    if (reportStatus && reportStatus !== 'ALL') reps = reps.filter((r) => r.status === reportStatus);
    if (dateFrom) reps = reps.filter((r) => r.observedAt >= dateFrom);
    if (dateTo) reps = reps.filter((r) => r.observedAt <= `${dateTo}T23:59:59`);
    return reps;
  };

  const filterBudgets = () => {
    let lines = store.budgetLines
      .filter((b) => visibleSiteIds.has(b.siteId))
      .map((b) => ({ ...b, siteName: siteNameOf(b.siteId), metrics: calculateBudgetLineMetrics(b) }));
    if (financialYear && financialYear !== 'ALL') lines = lines.filter((b) => b.financialYear === financialYear);
    if (fundingRoute && fundingRoute !== 'ALL') lines = lines.filter((b) => b.fundingRoute === fundingRoute);
    return lines;
  };

  let columns = [];
  let rows = [];

  switch (reportType) {
    case 'site-summary': {
      const dash = getFilteredDashboardData(req.user, { city, siteId, projectId, financialYear, fundingRoute });
      columns = ['Code', 'Site Name', 'City', 'Stage', 'Total Tasks', 'Completed', 'Overdue', 'Open Issues', 'Annual Budget', 'Spent So Far'];
      rows = dash.siteSummaries.map((s) => ({
        Code: s.code,
        'Site Name': s.name,
        City: s.city,
        Stage: s.stage,
        'Total Tasks': s.taskStats.total,
        Completed: s.taskStats.completed,
        Overdue: s.taskStats.overdue,
        'Open Issues': s.openIssuesCount,
        'Annual Budget': s.budgetSummary?.annualBudget ?? 0,
        'Spent So Far': s.budgetSummary?.spentSoFar ?? 0,
      }));
      break;
    }
    case 'project-progress': {
      const dash = getFilteredDashboardData(req.user, { city, siteId, projectId });
      columns = ['Site Name', 'City', 'Total Tasks', 'Completed', 'Pending', 'Progress %', 'Method'];
      rows = dash.siteSummaries.map((s) => ({
        'Site Name': s.name,
        City: s.city,
        'Total Tasks': s.taskStats.total,
        Completed: s.taskStats.completed,
        Pending: s.taskStats.pending,
        'Progress %': s.progress.percent ?? 'Pending % data',
        Method: s.progress.method,
      }));
      break;
    }
    case 'task':
    case 'overdue-task': {
      const tasks = filterTasks().filter((t) => (reportType === 'overdue-task' ? t.isOverdue : true));
      columns = ['Project', 'Site Name', 'Milestone', 'Task Name', 'Priority', 'Status', 'Due Date', 'Owner', 'Overdue'];
      rows = tasks.map((t) => ({
        Project: t.project,
        'Site Name': t.siteName,
        Milestone: t.milestone,
        'Task Name': t.taskName,
        Priority: t.priority,
        Status: t.status,
        'Due Date': t.dueDate || 'Not set',
        Owner: t.taskOwner,
        Overdue: t.isOverdue ? 'Yes' : 'No',
      }));
      break;
    }
    case 'milestone': {
      const tasks = filterTasks();
      const map = new Map();
      tasks.forEach((t) => {
        const key = `${t.project}::${t.milestone || 'Unassigned'}`;
        if (!map.has(key)) map.set(key, { project: t.project, site: t.siteName, milestone: t.milestone || 'Unassigned', tasks: [] });
        map.get(key).tasks.push(t);
      });
      columns = ['Project', 'Site Name', 'Milestone', 'Total Tasks', 'Completed', 'Overdue'];
      rows = Array.from(map.values()).map((m) => ({
        Project: m.project,
        'Site Name': m.site,
        Milestone: m.milestone,
        'Total Tasks': m.tasks.length,
        Completed: m.tasks.filter((t) => t.status === 'Completed').length,
        Overdue: m.tasks.filter((t) => t.isOverdue).length,
      }));
      break;
    }
    case 'field-activity':
    case 'plant-loss':
    case 'maintenance':
    case 'site-issue': {
      const typeMap = {
        'field-activity': null,
        'plant-loss': ['PLANT_LOSS'],
        maintenance: ['MAINTENANCE'],
        'site-issue': ['SITE_ISSUE'],
      };
      const reps = filterReports(typeMap[reportType]);
      columns = ['Type', 'Site Name', 'Title', 'Category', 'Severity', 'Quantity', 'Status', 'Submitted By', 'Observed At'];
      rows = reps.map((r) => ({
        Type: r.type,
        'Site Name': r.siteName,
        Title: r.title,
        Category: r.category,
        Severity: r.severity,
        Quantity: r.quantity ?? '',
        Status: r.status,
        'Submitted By': r.submittedByName,
        'Observed At': r.observedAt,
      }));
      break;
    }
    case 'monthly-budget': {
      const lines = filterBudgets().filter((b) => b.fundingRoute === 'Direct');
      columns = ['Period', 'Planned INR', 'Actual INR', 'Variance INR'];
      rows = BUDGET_PERIODS.map((key) => {
        const planned = lines.reduce((s, l) => s + Number(l.plan?.[key] || 0), 0);
        const actual = lines.reduce((s, l) => s + Number(l.actual?.[key] || 0), 0);
        return {
          Period: BUDGET_PERIOD_LABELS[key],
          'Planned INR': planned,
          'Actual INR': actual,
          'Variance INR': actual - planned,
        };
      });
      break;
    }
    case 'fy-budget': {
      const lines = filterBudgets();
      columns = ['FY', 'Funding Route', 'Site Name', 'Budget Head', 'Item', 'Annual Budget', 'On Calendar', 'Not On Calendar', 'Spent So Far', 'Remaining', 'Utilisation %'];
      rows = lines.map((b) => ({
        FY: b.financialYear,
        'Funding Route': b.fundingRoute,
        'Site Name': b.siteName,
        'Budget Head': b.budgetHead,
        Item: b.item,
        'Annual Budget': b.metrics.annualBudget,
        'On Calendar': b.metrics.onCalendar,
        'Not On Calendar': b.metrics.notOnCalendar,
        'Spent So Far': b.metrics.spentSoFar,
        Remaining: b.metrics.remainingAgainstActual,
        'Utilisation %': b.metrics.utilisationPct,
      }));
      break;
    }
    case 'partner': {
      const mappings = store.partnerSiteMappings.filter((m) => m.active && visibleSiteIds.has(m.siteId));
      const allowedMappings =
        req.user.role === ROLES.PARTNER
          ? mappings.filter((m) => m.partnerId === req.user.partnerId)
          : mappings;
      columns = ['Partner', 'Type', 'Site Name', 'City', 'Funding Scope'];
      rows = allowedMappings.map((m) => {
        const p = store.partners.find((pt) => pt.id === m.partnerId);
        return {
          Partner: p?.name || m.partnerId,
          Type: p?.type || '',
          'Site Name': siteNameOf(m.siteId),
          City: cityOf(m.siteId),
          'Funding Scope': m.fundingScope,
        };
      });
      break;
    }
    default:
      return res.status(404).json({ error: `Unknown report type "${reportType}".` });
  }

  return res.json({ reportType, columns, rows, generatedAt: new Date().toISOString() });
});

export default router;
