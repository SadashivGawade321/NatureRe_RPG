/**
 * Graph & spreadsheet validation helpers for Project Tracking (16-column structure)
 * and Budget Tracking (33-column structure).
 */

export const PROJECT_COLUMNS = [
  'Task List Name',
  'Milestone',
  'Task Name',
  'Parent Task Name',
  'Task',
  'Start Date',
  'Due Date',
  'Priority',
  'Status',
  'Task Owner',
  'Reviewer',
  'Work Hours',
  '% Complete',
  'Tags',
  'Predecessor',
  'Project',
];

export const VALID_STATUSES = ['Not Started', 'In Progress', 'Completed', 'On Hold'];
export const VALID_PRIORITIES = ['High', 'Medium', 'Low'];

/**
 * Checks whether assigning `parentTaskName` to `taskName` within `projectTasks` creates a self-reference or cycle.
 */
export function hasParentCycle(projectTasks, taskName, parentTaskName) {
  if (!parentTaskName) return false;
  const normalizedTarget = taskName.trim().toLowerCase();
  let current = parentTaskName.trim().toLowerCase();
  const visited = new Set([normalizedTarget]);

  const byName = new Map();
  projectTasks.forEach((t) => {
    byName.set(t.taskName.trim().toLowerCase(), (t.parentTaskName || '').trim().toLowerCase());
  });

  while (current) {
    if (visited.has(current)) return true;
    visited.add(current);
    current = byName.get(current) || '';
  }
  return false;
}

/**
 * Checks whether setting `predecessor` on `taskName` creates a circular dependency.
 */
export function hasPredecessorCycle(projectTasks, taskName, predecessor) {
  if (!predecessor) return false;
  const normalizedTarget = taskName.trim().toLowerCase();
  let current = predecessor.trim().toLowerCase();
  const visited = new Set([normalizedTarget]);

  const byName = new Map();
  projectTasks.forEach((t) => {
    byName.set(t.taskName.trim().toLowerCase(), (t.predecessor || '').trim().toLowerCase());
  });

  while (current) {
    if (visited.has(current)) return true;
    visited.add(current);
    current = byName.get(current) || '';
  }
  return false;
}
