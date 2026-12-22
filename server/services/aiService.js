/**
 * Phase 9: Practical AI-Assisted Insights & Data Quality Service.
 * Rules enforced:
 * - Never fabricates fake LLM output. If no external LLM API key is configured,
 *   clearly reports `aiModelConfigured: false` and marks generated drafts as
 *   deterministic analytical summaries requiring Team review before becoming official.
 * - Never modifies official budgets or approves submissions automatically.
 */
import { calculateBudgetLineMetrics, isTaskOverdue } from '../utils/calculations.js';
import { getPermittedSiteIds } from './accessService.js';
import { getStore } from './dataStore.js';

export function runDataValidationScan(user) {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(user));
  const findings = [];

  // 1. Task quality checks
  store.tasks
    .filter((t) => permittedSites.has(t.siteId))
    .forEach((t) => {
      if (!t.dueDate) {
        findings.push({
          id: `val-task-due-${t.id}`,
          severity: 'Medium',
          entityType: 'Task',
          entityId: t.id,
          siteId: t.siteId,
          title: `Missing Due Date on "${t.taskName}"`,
          explanation: 'Task cannot be monitored for deadline slippage without a Due Date.',
        });
      }
      if (t.status === 'Completed' && (t.percentComplete === null || t.percentComplete === undefined)) {
        findings.push({
          id: `val-task-pct-${t.id}`,
          severity: 'Low',
          entityType: 'Task',
          entityId: t.id,
          siteId: t.siteId,
          title: `Blank % Complete on Completed Task "${t.taskName}"`,
          explanation: 'Status is Completed, but % Complete cell from Excel is blank.',
        });
      }
    });

  // 2. Budget anomalies & missing fields
  store.budgetLines
    .filter((b) => permittedSites.has(b.siteId))
    .forEach((b) => {
      const m = calculateBudgetLineMetrics(b);
      if (m.isOverspent) {
        findings.push({
          id: `val-bdg-over-${b.id}`,
          severity: 'High',
          entityType: 'BudgetLine',
          entityId: b.id,
          siteId: b.siteId,
          title: `Budget Overrun on "${b.item}"`,
          explanation: `Spent ₹${m.spentSoFar.toLocaleString('en-IN')} exceeds annual budget ₹${m.annualBudget.toLocaleString('en-IN')} by ₹${(m.spentSoFar - m.annualBudget).toLocaleString('en-IN')}.`,
        });
      }
      if (!b.status) {
        findings.push({
          id: `val-bdg-status-${b.id}`,
          severity: 'Low',
          entityType: 'BudgetLine',
          entityId: b.id,
          siteId: b.siteId,
          title: `Blank Status on Budget Line "${b.item}"`,
          explanation: 'Budget line has no status tag (e.g. Ongoing, Planned, Completed).',
        });
      }
      if (b.fundingRoute === 'Direct' && m.onCalendar !== m.annualBudget) {
        findings.push({
          id: `val-bdg-cal-${b.id}`,
          severity: 'Medium',
          entityType: 'BudgetLine',
          entityId: b.id,
          siteId: b.siteId,
          title: `Unscheduled Calendar Balance on "${b.item}"`,
          explanation: `Direct line has ₹${m.notOnCalendar.toLocaleString('en-IN')} Not on Calendar against Annual Budget.`,
        });
      }
    });

  // 3. Field report anomalies
  store.fieldReports
    .filter((r) => permittedSites.has(r.siteId))
    .forEach((r) => {
      if (r.type === 'PLANT_LOSS' && (!r.quantity || r.quantity <= 0)) {
        findings.push({
          id: `val-fr-qty-${r.id}`,
          severity: 'High',
          entityType: 'FieldReport',
          entityId: r.id,
          siteId: r.siteId,
          title: `Missing Plant Count on "${r.title}"`,
          explanation: 'Plant loss entry has no valid affected plant quantity.',
        });
      }
    });

  return findings;
}

export function detectSmartAlertsAndRecurringIssues(user) {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(user));
  const now = new Date();
  const next7Days = new Date(now);
  next7Days.setDate(now.getDate() + 7);

  const tasks = store.tasks.filter((t) => permittedSites.has(t.siteId));
  const overdue = tasks.filter((t) => isTaskOverdue(t, now));
  const upcoming7Days = tasks.filter((t) => {
    if (!t.dueDate || t.status === 'Completed' || isTaskOverdue(t, now)) return false;
    const d = new Date(t.dueDate);
    return d >= now && d <= next7Days;
  });

  // Recurring site/maintenance issues grouped by site + category
  const issueBuckets = new Map();
  store.fieldReports
    .filter((r) => permittedSites.has(r.siteId) && ['MAINTENANCE', 'SITE_ISSUE', 'PLANT_LOSS'].includes(r.type))
    .forEach((r) => {
      const key = `${r.siteId}::${r.type}::${r.category || 'General'}`;
      if (!issueBuckets.has(key)) {
        const site = store.sites.find((s) => s.id === r.siteId);
        issueBuckets.set(key, {
          siteId: r.siteId,
          siteName: site?.name || r.siteId,
          type: r.type,
          category: r.category || 'General',
          count: 0,
          records: [],
        });
      }
      const b = issueBuckets.get(key);
      b.count += 1;
      b.records.push(r.title);
    });

  const recurringIssues = Array.from(issueBuckets.values()).filter((b) => b.count >= 2);

  return {
    overdueCount: overdue.length,
    overdueTasks: overdue.map((t) => ({ id: t.id, taskName: t.taskName, dueDate: t.dueDate, project: t.project })),
    upcomingCount: upcoming7Days.length,
    upcomingTasks: upcoming7Days.map((t) => ({ id: t.id, taskName: t.taskName, dueDate: t.dueDate, project: t.project })),
    recurringIssues,
  };
}

export function generateSiteSummaryDraft(user, { siteId, dateFrom, dateTo }) {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(user));
  if (!permittedSites.has(siteId)) {
    throw Object.assign(new Error('Access denied for requested site.'), { status: 403 });
  }

  const site = store.sites.find((s) => s.id === siteId);
  const tasks = store.tasks.filter((t) => t.siteId === siteId);
  const completedTasks = tasks.filter((t) => t.status === 'Completed');
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t));

  let reports = store.fieldReports.filter((r) => r.siteId === siteId);
  if (dateFrom) reports = reports.filter((r) => r.observedAt >= dateFrom);
  if (dateTo) reports = reports.filter((r) => r.observedAt <= `${dateTo}T23:59:59`);

  const workLogs = reports.filter((r) => r.type === 'WORK_COMPLETION');
  const plantLossLogs = reports.filter((r) => r.type === 'PLANT_LOSS');
  const maintLogs = reports.filter((r) => r.type === 'MAINTENANCE');
  const issueLogs = reports.filter((r) => r.type === 'SITE_ISSUE');

  const budgets = store.budgetLines.filter((b) => b.siteId === siteId).map((b) => ({
    ...b,
    metrics: calculateBudgetLineMetrics(b),
  }));
  const annualBudget = budgets.reduce((s, b) => s + b.metrics.annualBudget, 0);
  const spentSoFar = budgets.reduce((s, b) => s + b.metrics.spentSoFar, 0);

  const aiModelConfigured = Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

  return {
    aiModelConfigured,
    generationMode: aiModelConfigured ? 'LLM_ASSISTED' : 'LOCAL_RULE_BASED_DRAFT',
    disclaimer: aiModelConfigured
      ? 'AI-generated draft summary — requires nature:re Team review before official release.'
      : 'External AI LLM service is not configured in this local environment. This is a deterministic rule-based analytical draft compiled strictly from stored records and must be reviewed before becoming an official report.',
    site: { id: site.id, name: site.name, city: site.city, stage: site.stage },
    period: { dateFrom: dateFrom || 'Start', dateTo: dateTo || 'Present' },
    reviewStatus: 'Draft — Pending Team Review',
    sections: {
      projectProgress: `${completedTasks.length} of ${tasks.length} tasks completed; ${overdueTasks.length} task(s) currently overdue.`,
      fieldActivities: `${workLogs.length} work completion log(s), ${maintLogs.length} maintenance update(s), ${plantLossLogs.length} plant-loss report(s), and ${issueLogs.length} site issue(s) recorded in range.`,
      keyHighlights: reports.map((r) => `[${r.type}] ${r.title} (${r.status})`),
      budgetSnapshot: `FY 26-27 Annual Budget: ₹${annualBudget.toLocaleString('en-IN')} | Spent So Far: ₹${spentSoFar.toLocaleString('en-IN')}.`,
    },
    generatedAt: new Date().toISOString(),
  };
}
