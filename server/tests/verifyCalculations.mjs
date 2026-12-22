import assert from 'node:assert/strict';
import {
  calculateBudgetLineMetrics,
  calculateProjectProgress,
  isTaskOverdue,
  PROGRESS_METHODS,
} from '../utils/calculations.js';

// 1. Direct budget line (overspent case matching Sample Site B Row 7 semantics)
const directOverspent = calculateBudgetLineMetrics({
  fundingRoute: 'Direct',
  annualBudget: 150000,
  plan: { aprMay: 150000 },
  actual: { aprMay: 162000 },
});
assert.equal(directOverspent.onCalendar, 150000);
assert.equal(directOverspent.notOnCalendar, 0);
assert.equal(directOverspent.spentSoFar, 162000);
assert.equal(directOverspent.remainingAgainstActual, -12000);
assert.equal(directOverspent.isOverspent, true);

// 2. Through Partnership line (no monthly calendar required)
const partnershipLine = calculateBudgetLineMetrics({
  fundingRoute: 'Through Partnership',
  annualBudget: 500000,
  plan: {},
  actual: {},
});
assert.equal(partnershipLine.onCalendar, 0);
assert.equal(partnershipLine.notOnCalendar, 500000);
assert.equal(partnershipLine.spentSoFar, 0);
assert.equal(partnershipLine.hasMissingActuals, false);

// 3. Zero annual budget safety
const zeroBudget = calculateBudgetLineMetrics({
  fundingRoute: 'Direct',
  annualBudget: 0,
  plan: {},
  actual: {},
});
assert.equal(zeroBudget.utilisationPct, 0);

// 4. Overdue task detection
const refDate = new Date('2026-12-16T12:00:00Z');
assert.equal(isTaskOverdue({ dueDate: '2026-12-10', status: 'In Progress' }, refDate), true);
assert.equal(isTaskOverdue({ dueDate: '2026-12-10', status: 'Completed' }, refDate), false);
assert.equal(isTaskOverdue({ dueDate: null, status: 'In Progress' }, refDate), false);

// 5. Configurable progress calculation without fabricating missing values
const blankProgress = calculateProjectProgress(
  [{ status: 'Completed', percentComplete: null }],
  PROGRESS_METHODS.EXPLICIT_PERCENT_AVG
);
assert.equal(blankProgress.percent, null);

console.log('All Phase 1 domain calculation checks passed.');
