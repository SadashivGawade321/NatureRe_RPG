/**
 * Pure domain calculations for budgets, overdue tasks, and configurable project progress.
 * Preserves exact Excel workbook semantics (Apr+May combined period, Direct vs Through Partnership).
 */

export const BUDGET_PERIODS = [
  'aprMay',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
  'jan',
  'feb',
  'mar',
];

export const BUDGET_PERIOD_LABELS = {
  aprMay: 'Apr+May',
  jun: 'Jun',
  jul: 'Jul',
  aug: 'Aug',
  sep: 'Sep',
  oct: 'Oct',
  nov: 'Nov',
  dec: 'Dec',
  jan: 'Jan',
  feb: 'Feb',
  mar: 'Mar',
};

function toSafeNumber(value) {
  if (value === null || value === undefined || value === '') return 0;
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

/**
 * Computes automatic budget line metrics from stored annual budget and monthly plan/actual maps.
 * Mirrors Excel formulas:
 *   On calendar = SUM(H:R)
 *   Not on calendar = Annual budget - On calendar
 *   Spent so far = SUM(S:AC)
 */
export function calculateBudgetLineMetrics(line) {
  const annualBudget = toSafeNumber(line.annualBudget);
  const plan = line.plan || {};
  const actual = line.actual || {};

  const onCalendar = BUDGET_PERIODS.reduce((sum, key) => sum + toSafeNumber(plan[key]), 0);
  const notOnCalendar = annualBudget - onCalendar;
  const spentSoFar = BUDGET_PERIODS.reduce((sum, key) => sum + toSafeNumber(actual[key]), 0);
  const remainingAgainstActual = annualBudget - spentSoFar;
  const utilisationPct = annualBudget > 0 ? Number(((spentSoFar / annualBudget) * 100).toFixed(1)) : 0;

  return {
    annualBudget,
    onCalendar,
    notOnCalendar,
    spentSoFar,
    remainingAgainstActual,
    utilisationPct,
    isOverspent: spentSoFar > annualBudget && annualBudget > 0,
    hasMissingActuals:
      line.fundingRoute === 'Through Partnership'
        ? false
        : BUDGET_PERIODS.some((key) => actual[key] === null || actual[key] === undefined),
  };
}

/**
 * Determines whether a task is overdue relative to referenceDate (YYYY-MM-DD or Date).
 */
export function isTaskOverdue(task, referenceDate = new Date()) {
  if (!task || !task.dueDate) return false;
  if (task.status === 'Completed') return false;

  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) return false;

  const refDay = new Date(referenceDate);
  refDay.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < refDay;
}

/**
 * Configurable progress calculation methods.
 * IMPORTANT: Org confirmation is pending; this provides transparent methods without silently inventing % Complete.
 */
export const PROGRESS_METHODS = {
  COMPLETED_TASK_RATIO: 'completed_task_ratio',
  EXPLICIT_PERCENT_AVG: 'explicit_percent_avg',
  HYBRID_STATUS_FALLBACK: 'hybrid_status_fallback',
};

export function calculateProjectProgress(tasks, method = PROGRESS_METHODS.EXPLICIT_PERCENT_AVG) {
  if (!tasks || tasks.length === 0) {
    return {
      percent: null,
      method,
      explicitValueCount: 0,
      totalTasks: 0,
      note: 'No tasks recorded yet.',
    };
  }

  const explicitTasks = tasks.filter(
    (t) => t.percentComplete !== null && t.percentComplete !== undefined && t.percentComplete !== ''
  );

  if (method === PROGRESS_METHODS.COMPLETED_TASK_RATIO) {
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    return {
      percent: Number(((completed / tasks.length) * 100).toFixed(1)),
      method,
      explicitValueCount: explicitTasks.length,
      totalTasks: tasks.length,
      note: 'Calculated from Completed tasks / Total tasks (provisional — awaiting official methodology confirmation).',
    };
  }

  if (method === PROGRESS_METHODS.HYBRID_STATUS_FALLBACK) {
    const sum = tasks.reduce((acc, t) => {
      if (t.percentComplete !== null && t.percentComplete !== undefined && t.percentComplete !== '') {
        return acc + toSafeNumber(t.percentComplete);
      }
      if (t.status === 'Completed') return acc + 100;
      if (t.status === 'In Progress') return acc + 50;
      return acc;
    }, 0);
    return {
      percent: Number((sum / tasks.length).toFixed(1)),
      method,
      explicitValueCount: explicitTasks.length,
      totalTasks: tasks.length,
      note: 'Uses source % Complete where entered, with provisional status fallback for blank rows.',
    };
  }

  // Default: EXPLICIT_PERCENT_AVG — never silently fabricate percentages when source % Complete is blank
  if (explicitTasks.length === 0) {
    return {
      percent: null,
      method,
      explicitValueCount: 0,
      totalTasks: tasks.length,
      note: 'Source % Complete is blank across tasks; switch methodology in Settings or enter task % Complete.',
    };
  }

  const avg = explicitTasks.reduce((acc, t) => acc + toSafeNumber(t.percentComplete), 0) / explicitTasks.length;
  return {
    percent: Number(avg.toFixed(1)),
    method,
    explicitValueCount: explicitTasks.length,
    totalTasks: tasks.length,
    note: `Average of ${explicitTasks.length} of ${tasks.length} tasks that have explicit % Complete values.`,
  };
}
