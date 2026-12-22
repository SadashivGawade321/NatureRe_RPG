/**
 * Dynamic dashboard & site summary aggregation service.
 * All metrics are calculated from stored records—never hardcoded.
 */
import { ROLES, ROLE_LABELS } from '../config/roles.js';
import {
  BUDGET_PERIODS,
  BUDGET_PERIOD_LABELS,
  calculateBudgetLineMetrics,
  calculateProjectProgress,
  isTaskOverdue,
} from '../utils/calculations.js';
import { getPermittedSiteIds } from './accessService.js';
import { getStore } from './dataStore.js';

export function getFilteredDashboardData(user, filters = {}) {
  const store = getStore();
  const permittedSiteIds = getPermittedSiteIds(user);

  let visibleSites = store.sites.filter((s) => permittedSiteIds.includes(s.id));

  if (filters.city && filters.city !== 'ALL') {
    visibleSites = visibleSites.filter((s) => s.city === filters.city);
  }
  if (filters.siteId && filters.siteId !== 'ALL') {
    visibleSites = visibleSites.filter((s) => s.id === filters.siteId);
  }

  const visibleSiteIds = new Set(visibleSites.map((s) => s.id));

  let visibleProjects = store.projects.filter((p) => visibleSiteIds.has(p.siteId));
  if (filters.projectId && filters.projectId !== 'ALL') {
    visibleProjects = visibleProjects.filter((p) => p.id === filters.projectId);
  }
  const visibleProjectIds = new Set(visibleProjects.map((p) => p.id));

  let visibleTasks = store.tasks.filter(
    (t) => visibleSiteIds.has(t.siteId) && visibleProjectIds.has(t.projectId)
  );
  if (filters.dateFrom) {
    visibleTasks = visibleTasks.filter((t) => !t.dueDate || t.dueDate >= filters.dateFrom);
  }
  if (filters.dateTo) {
    visibleTasks = visibleTasks.filter((t) => !t.dueDate || t.dueDate <= filters.dateTo);
  }

  // Reference date defaults to current date
  const now = new Date();
  const tasksWithOverdue = visibleTasks.map((t) => ({
    ...t,
    isOverdue: isTaskOverdue(t, now),
  }));

  let visibleBudgets = store.budgetLines.filter((b) => visibleSiteIds.has(b.siteId));
  if (filters.financialYear && filters.financialYear !== 'ALL') {
    visibleBudgets = visibleBudgets.filter((b) => b.financialYear === filters.financialYear);
  }
  if (filters.fundingRoute && filters.fundingRoute !== 'ALL') {
    visibleBudgets = visibleBudgets.filter((b) => b.fundingRoute === filters.fundingRoute);
  }

  const hideFinancials = user.role === ROLES.SITE_STAFF;
  const computedBudgets = hideFinancials
    ? []
    : visibleBudgets.map((line) => ({
        ...line,
        metrics: calculateBudgetLineMetrics(line),
      }));

  // Partners only see approved field reports and approved photographs
  let visibleFieldReports = store.fieldReports.filter((r) => visibleSiteIds.has(r.siteId));
  if (filters.dateFrom) {
    visibleFieldReports = visibleFieldReports.filter((r) => r.observedAt >= filters.dateFrom);
  }
  if (filters.dateTo) {
    visibleFieldReports = visibleFieldReports.filter((r) => r.observedAt <= `${filters.dateTo}T23:59:59`);
  }
  let visiblePhotos = store.photographs.filter((p) => visibleSiteIds.has(p.siteId));

  if (user.role === ROLES.PARTNER) {
    visibleFieldReports = visibleFieldReports.filter((r) => r.status === 'Approved');
    visiblePhotos = visiblePhotos.filter((p) => p.approved);
  }

  const totalSites = visibleSites.length;
  const activeProjects = visibleProjects.filter((p) => p.status === 'Active').length;
  const totalTasks = tasksWithOverdue.length;
  const completedTasks = tasksWithOverdue.filter((t) => t.status === 'Completed').length;
  const pendingTasks = tasksWithOverdue.filter((t) => t.status !== 'Completed').length;
  const overdueTasks = tasksWithOverdue.filter((t) => t.isOverdue).length;
  const awaitingReview =
    tasksWithOverdue.filter((t) => t.reviewStatus === 'Pending Review').length +
    visibleFieldReports.filter((r) => ['Submitted', 'Under Review'].includes(r.status)).length;

  const annualBudget = computedBudgets.reduce((s, b) => s + b.metrics.annualBudget, 0);
  const actualSpending = computedBudgets.reduce((s, b) => s + b.metrics.spentSoFar, 0);
  const onCalendarTotal = computedBudgets.reduce((s, b) => s + b.metrics.onCalendar, 0);
  const notOnCalendarTotal = computedBudgets.reduce((s, b) => s + b.metrics.notOnCalendar, 0);
  const budgetUtilisationPct =
    annualBudget > 0 ? Number(((actualSpending / annualBudget) * 100).toFixed(1)) : 0;

  const progressMethod = store.settings?.progressMethod;

  // Site-wise summaries
  const siteSummaries = visibleSites.map((site) => {
    const sTasks = tasksWithOverdue.filter((t) => t.siteId === site.id);
    const sBudgets = computedBudgets.filter((b) => b.siteId === site.id);
    const sReports = visibleFieldReports.filter((r) => r.siteId === site.id);
    const sPartners = store.partnerSiteMappings
      .filter((m) => m.siteId === site.id && m.active)
      .map((m) => store.partners.find((p) => p.id === m.partnerId))
      .filter(Boolean);

    const sAnnual = sBudgets.reduce((sum, b) => sum + b.metrics.annualBudget, 0);
    const sSpent = sBudgets.reduce((sum, b) => sum + b.metrics.spentSoFar, 0);

    return {
      ...site,
      taskStats: {
        total: sTasks.length,
        completed: sTasks.filter((t) => t.status === 'Completed').length,
        pending: sTasks.filter((t) => t.status !== 'Completed').length,
        overdue: sTasks.filter((t) => t.isOverdue).length,
      },
      progress: calculateProjectProgress(sTasks, progressMethod),
      openIssuesCount: sReports.filter(
        (r) => r.type === 'SITE_ISSUE' && !['Approved', 'Rejected'].includes(r.status)
      ).length,
      plantLossAlertsCount: sReports.filter((r) => r.type === 'PLANT_LOSS').length,
      recentFieldActivityCount: sReports.length,
      budgetSummary: hideFinancials
        ? null
        : {
            annualBudget: sAnnual,
            spentSoFar: sSpent,
            utilisationPct: sAnnual > 0 ? Number(((sSpent / sAnnual) * 100).toFixed(1)) : 0,
          },
      partners:
        user.role === ROLES.PARTNER
          ? sPartners.filter((p) => p.id === user.partnerId).map((p) => ({ id: p.id, name: p.name }))
          : sPartners.map((p) => ({ id: p.id, name: p.name })),
    };
  });

  // Monthly Planned vs Actual (Direct lines)
  const monthlySpendChart = hideFinancials
    ? []
    : BUDGET_PERIODS.map((periodKey) => {
        const directLines = computedBudgets.filter((b) => b.fundingRoute === 'Direct');
        const planned = directLines.reduce((sum, b) => sum + Number(b.plan?.[periodKey] || 0), 0);
        const actual = directLines.reduce((sum, b) => sum + Number(b.actual?.[periodKey] || 0), 0);
        return {
          period: BUDGET_PERIOD_LABELS[periodKey],
          planned,
          actual,
        };
      });

  // Task status distribution
  const taskStatusDistribution = ['Not Started', 'In Progress', 'Completed', 'On Hold'].map(
    (status) => ({
      status,
      count: tasksWithOverdue.filter((t) => t.status === status).length,
    })
  );

  // Funding route distribution
  const fundingRouteDistribution = hideFinancials
    ? []
    : ['Direct', 'Through Partnership'].map((route) => {
        const lines = computedBudgets.filter((b) => b.fundingRoute === route);
        return {
          route,
          annualBudget: lines.reduce((s, l) => s + l.metrics.annualBudget, 0),
          spentSoFar: lines.reduce((s, l) => s + l.metrics.spentSoFar, 0),
          count: lines.length,
        };
      });

  // Financial alerts (overspent lines)
  const financialAlerts = hideFinancials
    ? []
    : computedBudgets
        .filter((b) => b.metrics.isOverspent)
        .map((b) => ({
          id: b.id,
          siteId: b.siteId,
          siteName: b.projectSiteLabel,
          item: b.item,
          annualBudget: b.metrics.annualBudget,
          spentSoFar: b.metrics.spentSoFar,
          variance: b.metrics.spentSoFar - b.metrics.annualBudget,
        }));

  const recentActivities = store.activityLogs
    .filter((log) => !log.siteId || visibleSiteIds.has(log.siteId))
    .slice(0, 8);

  return {
    roleContext: {
      role: user.role,
      roleLabel: ROLE_LABELS[user.role],
      permittedSiteCount: permittedSiteIds.length,
      progressMethodology: {
        method: progressMethod,
        confirmedByOrg: Boolean(store.settings?.progressMethodConfirmedByOrg),
      },
    },
    kpis: {
      totalSites,
      activeProjects,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      awaitingReview,
      annualBudget: hideFinancials ? null : annualBudget,
      actualSpending: hideFinancials ? null : actualSpending,
      onCalendarTotal: hideFinancials ? null : onCalendarTotal,
      notOnCalendarTotal: hideFinancials ? null : notOnCalendarTotal,
      budgetUtilisationPct: hideFinancials ? null : budgetUtilisationPct,
    },
    siteSummaries,
    charts: {
      monthlySpendChart,
      taskStatusDistribution,
      fundingRouteDistribution,
    },
    lists: {
      overdueTaskList: tasksWithOverdue.filter((t) => t.isOverdue).slice(0, 6),
      upcomingDeadlines: tasksWithOverdue
        .filter((t) => !t.isOverdue && t.dueDate && t.status !== 'Completed')
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .slice(0, 6),
      pendingReviewTasks: tasksWithOverdue.filter((t) => t.reviewStatus === 'Pending Review'),
      recentFieldReports: visibleFieldReports.slice(0, 6),
      plantLossAlerts: visibleFieldReports.filter((r) => r.type === 'PLANT_LOSS'),
      maintenanceIssues: visibleFieldReports.filter((r) =>
        ['MAINTENANCE', 'SITE_ISSUE'].includes(r.type)
      ),
      financialAlerts,
      recentActivities,
      visiblePhotosCount: visiblePhotos.length,
    },
    filterOptions: {
      cities: ['Mumbai', 'Pune'],
      sites: store.sites
        .filter((s) => permittedSiteIds.includes(s.id))
        .map((s) => ({ id: s.id, name: s.name, city: s.city })),
      projects: store.projects
        .filter((p) => permittedSiteIds.includes(p.siteId))
        .map((p) => ({ id: p.id, name: p.name, siteId: p.siteId })),
      financialYears: ['FY 26-27'],
    },
  };
}
