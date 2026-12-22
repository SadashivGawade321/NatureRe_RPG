/**
 * Phase 2: Full Project, Milestone, and 16-column Task Management API + Excel Import commit.
 */
import express from 'express';
import crypto from 'crypto';
import { PERMISSIONS, ROLES } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { canUserAccessSite, getPermittedSiteIds } from '../services/accessService.js';
import { recordActivity } from '../services/auditService.js';
import { getStore, persistStore } from '../services/dataStore.js';
import { calculateProjectProgress, isTaskOverdue } from '../utils/calculations.js';
import {
  VALID_PRIORITIES,
  VALID_STATUSES,
  hasParentCycle,
  hasPredecessorCycle,
} from '../utils/validators.js';

const router = express.Router();

function enrichTask(task) {
  const store = getStore();
  const site = store.sites.find((s) => s.id === task.siteId);
  return {
    ...task,
    siteName: site?.name || task.siteId,
    city: site?.city || '',
    isOverdue: isTaskOverdue(task),
  };
}

/**
 * List permitted projects with task & milestone statistics.
 */
router.get('/projects', authenticate, (req, res) => {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(req.user));
  const progressMethod = store.settings?.progressMethod;

  const projects = store.projects
    .filter((p) => permittedSites.has(p.siteId))
    .map((p) => {
      const site = store.sites.find((s) => s.id === p.siteId);
      const pTasks = store.tasks.filter((t) => t.projectId === p.id).map(enrichTask);
      const milestones = Array.from(new Set(pTasks.map((t) => t.milestone).filter(Boolean)));
      return {
        ...p,
        siteName: site?.name || p.siteId,
        city: site?.city || '',
        totalTasks: pTasks.length,
        completedTasks: pTasks.filter((t) => t.status === 'Completed').length,
        pendingTasks: pTasks.filter((t) => t.status !== 'Completed').length,
        overdueTasks: pTasks.filter((t) => t.isOverdue).length,
        milestonesCount: milestones.length,
        progress: calculateProjectProgress(pTasks, progressMethod),
      };
    });

  res.json({ projects });
});

router.post('/projects', authenticate, requirePermission(PERMISSIONS.MANAGE_PROJECTS_TASKS), (req, res) => {
  const { name, siteId, financialYear = 'FY 26-27', status = 'Active' } = req.body || {};
  const store = getStore();
  if (!name || !siteId) {
    return res.status(400).json({ error: 'Project name and siteId are required.' });
  }
  const site = store.sites.find((s) => s.id === siteId);
  if (!site) return res.status(400).json({ error: 'Invalid siteId.' });

  const project = {
    id: `proj-${crypto.randomUUID().slice(0, 6)}`,
    name: name.trim(),
    siteId,
    financialYear,
    status,
  };
  store.projects.push(project);
  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'Project',
    recordId: project.id,
    action: 'CREATE_PROJECT',
    newValue: project,
    siteId,
    projectId: project.id,
  });

  return res.status(201).json({ project });
});

/**
 * List tasks filtered by permitted sites and query filters.
 */
router.get('/tasks', authenticate, (req, res) => {
  const store = getStore();
  const permittedSites = new Set(getPermittedSiteIds(req.user));
  const { siteId, projectId, status, priority, milestone, search, overdueOnly } = req.query;

  let tasks = store.tasks.filter((t) => permittedSites.has(t.siteId)).map(enrichTask);

  if (siteId && siteId !== 'ALL') tasks = tasks.filter((t) => t.siteId === siteId);
  if (projectId && projectId !== 'ALL') tasks = tasks.filter((t) => t.projectId === projectId);
  if (status && status !== 'ALL') tasks = tasks.filter((t) => t.status === status);
  if (priority && priority !== 'ALL') tasks = tasks.filter((t) => t.priority === priority);
  if (milestone && milestone !== 'ALL') tasks = tasks.filter((t) => t.milestone === milestone);
  if (overdueOnly === 'true') tasks = tasks.filter((t) => t.isOverdue);

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    tasks = tasks.filter(
      (t) =>
        t.taskName.toLowerCase().includes(q) ||
        (t.taskDescription || '').toLowerCase().includes(q) ||
        (t.taskOwner || '').toLowerCase().includes(q) ||
        (t.milestone || '').toLowerCase().includes(q) ||
        (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
    );
  }

  // Milestone summary derived from filtered tasks
  const milestoneMap = new Map();
  tasks.forEach((t) => {
    const mName = t.milestone || 'Unassigned Milestone';
    if (!milestoneMap.has(mName)) {
      milestoneMap.set(mName, { name: mName, project: t.project, siteName: t.siteName, tasks: [] });
    }
    milestoneMap.get(mName).tasks.push(t);
  });

  const milestones = Array.from(milestoneMap.values()).map((m) => {
    const completed = m.tasks.filter((t) => t.status === 'Completed').length;
    const overdue = m.tasks.filter((t) => t.isOverdue).length;
    const dueDates = m.tasks.map((t) => t.dueDate).filter(Boolean).sort();
    return {
      name: m.name,
      project: m.project,
      siteName: m.siteName,
      totalTasks: m.tasks.length,
      completedTasks: completed,
      incompleteTasks: m.tasks.length - completed,
      overdueTasks: overdue,
      delayed: overdue > 0,
      targetDueDate: dueDates.length ? dueDates[dueDates.length - 1] : null,
      completionPct: m.tasks.length ? Math.round((completed / m.tasks.length) * 100) : 0,
    };
  });

  res.json({ tasks, milestones });
});

/**
 * Create a new 16-column task with cycle validation.
 */
router.post('/tasks', authenticate, requirePermission(PERMISSIONS.MANAGE_PROJECTS_TASKS), (req, res) => {
  const store = getStore();
  const body = req.body || {};

  if (!body.taskName || !body.projectId) {
    return res.status(400).json({ error: 'Task Name and Project are required.' });
  }

  const project = store.projects.find((p) => p.id === body.projectId);
  if (!project) return res.status(400).json({ error: 'Invalid project selected.' });

  const status = VALID_STATUSES.includes(body.status) ? body.status : 'Not Started';
  const priority = VALID_PRIORITIES.includes(body.priority) ? body.priority : 'Medium';

  const projectTasks = store.tasks.filter((t) => t.projectId === project.id);
  if (hasParentCycle(projectTasks, body.taskName, body.parentTaskName)) {
    return res.status(400).json({ error: 'Invalid Parent Task Name: circular or self-referencing hierarchy.' });
  }
  if (hasPredecessorCycle(projectTasks, body.taskName, body.predecessor)) {
    return res.status(400).json({ error: 'Invalid Predecessor: circular task dependency detected.' });
  }

  const tags = Array.isArray(body.tags)
    ? body.tags
    : String(body.tags || '')
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean);

  const task = {
    id: `tsk-${crypto.randomUUID().slice(0, 6)}`,
    projectId: project.id,
    siteId: project.siteId,
    taskListName: body.taskListName || 'General',
    milestone: body.milestone || '',
    taskName: body.taskName.trim(),
    parentTaskName: (body.parentTaskName || '').trim(),
    taskDescription: (body.taskDescription || '').trim(),
    startDate: body.startDate || null,
    dueDate: body.dueDate || null,
    priority,
    status,
    taskOwner: (body.taskOwner || '').trim(),
    reviewer: (body.reviewer || '').trim(),
    workHours: body.workHours === '' || body.workHours === null || body.workHours === undefined ? null : Number(body.workHours),
    percentComplete:
      body.percentComplete === '' || body.percentComplete === null || body.percentComplete === undefined
        ? null
        : Number(body.percentComplete),
    tags,
    predecessor: (body.predecessor || '').trim(),
    project: project.name,
    reviewStatus: 'Not Submitted',
  };

  store.tasks.push(task);
  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'Task',
    recordId: task.id,
    action: 'CREATE_TASK',
    newValue: { taskName: task.taskName, status: task.status, priority: task.priority },
    siteId: task.siteId,
    projectId: task.projectId,
  });

  return res.status(201).json({ task: enrichTask(task) });
});

/**
 * Update a task (nature:re Team edits fields; Site Staff can submit assigned task for review).
 */
router.patch('/tasks/:id', authenticate, (req, res) => {
  const store = getStore();
  const task = store.tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found.' });

  if (!canUserAccessSite(req.user, task.siteId)) {
    return res.status(403).json({ error: 'Access denied for this site.' });
  }

  const isTeam = req.user.role === ROLES.TEAM;
  const isStaff = req.user.role === ROLES.SITE_STAFF;
  if (!isTeam && !isStaff) {
    return res.status(403).json({ error: 'Your role has view-only access to tasks.' });
  }

  const previousValue = { ...task };
  const body = req.body || {};

  if (isStaff) {
    // Site staff may only update status/percentComplete or submit for review on their site
    if (body.status && VALID_STATUSES.includes(body.status)) task.status = body.status;
    if (body.percentComplete !== undefined) {
      task.percentComplete = body.percentComplete === '' || body.percentComplete === null ? null : Number(body.percentComplete);
    }
    if (body.submitForReview) {
      task.reviewStatus = 'Pending Review';
    }
  } else {
    const projectTasks = store.tasks.filter((t) => t.projectId === task.projectId && t.id !== task.id);
    const nextName = (body.taskName ?? task.taskName).trim();
    const nextParent = (body.parentTaskName ?? task.parentTaskName ?? '').trim();
    const nextPred = (body.predecessor ?? task.predecessor ?? '').trim();

    if (hasParentCycle(projectTasks, nextName, nextParent)) {
      return res.status(400).json({ error: 'Circular parent-child task relationship detected.' });
    }
    if (hasPredecessorCycle(projectTasks, nextName, nextPred)) {
      return res.status(400).json({ error: 'Circular predecessor dependency detected.' });
    }

    if (body.taskListName !== undefined) task.taskListName = body.taskListName;
    if (body.milestone !== undefined) task.milestone = body.milestone;
    task.taskName = nextName;
    task.parentTaskName = nextParent;
    if (body.taskDescription !== undefined) task.taskDescription = body.taskDescription;
    if (body.startDate !== undefined) task.startDate = body.startDate || null;
    if (body.dueDate !== undefined) task.dueDate = body.dueDate || null;
    if (body.priority && VALID_PRIORITIES.includes(body.priority)) task.priority = body.priority;
    if (body.status && VALID_STATUSES.includes(body.status)) task.status = body.status;
    if (body.taskOwner !== undefined) task.taskOwner = body.taskOwner;
    if (body.reviewer !== undefined) task.reviewer = body.reviewer;
    if (body.workHours !== undefined) {
      task.workHours = body.workHours === '' || body.workHours === null ? null : Number(body.workHours);
    }
    if (body.percentComplete !== undefined) {
      task.percentComplete = body.percentComplete === '' || body.percentComplete === null ? null : Number(body.percentComplete);
    }
    if (body.tags !== undefined) {
      task.tags = Array.isArray(body.tags)
        ? body.tags
        : String(body.tags || '')
            .split(/[;,]/)
            .map((s) => s.trim())
            .filter(Boolean);
    }
    task.predecessor = nextPred;
    if (body.submitForReview) task.reviewStatus = 'Pending Review';
  }

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'Task',
    recordId: task.id,
    action: 'UPDATE_TASK',
    previousValue: { status: previousValue.status, percentComplete: previousValue.percentComplete },
    newValue: { status: task.status, percentComplete: task.percentComplete, reviewStatus: task.reviewStatus },
    siteId: task.siteId,
    projectId: task.projectId,
  });

  return res.json({ task: enrichTask(task) });
});

/**
 * Reviewer decision endpoint: Approve or Request Correction on a task.
 */
router.post('/tasks/:id/review', authenticate, requirePermission(PERMISSIONS.REVIEW_SUBMISSIONS), (req, res) => {
  const store = getStore();
  const task = store.tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found.' });

  const { decision, notes = '' } = req.body || {};
  if (!['Approved', 'Correction Required'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be Approved or Correction Required.' });
  }

  const prevReview = task.reviewStatus;
  task.reviewStatus = decision;
  if (decision === 'Approved' && task.status !== 'Completed') {
    task.status = 'Completed';
  }
  if (decision === 'Correction Required' && task.status === 'Completed') {
    task.status = 'In Progress';
  }

  task.lastReviewedBy = req.user.name;
  task.lastReviewedAt = new Date().toISOString();
  task.reviewNotes = notes;

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'Task',
    recordId: task.id,
    action: decision === 'Approved' ? 'APPROVE_TASK' : 'REQUEST_TASK_CORRECTION',
    previousValue: { reviewStatus: prevReview },
    newValue: { reviewStatus: task.reviewStatus, notes },
    siteId: task.siteId,
    projectId: task.projectId,
  });

  return res.json({ task: enrichTask(task) });
});

/**
 * Delete a task (preserves audit history!).
 */
router.delete('/tasks/:id', authenticate, requirePermission(PERMISSIONS.MANAGE_PROJECTS_TASKS), (req, res) => {
  const store = getStore();
  const idx = store.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Task not found.' });

  const [removed] = store.tasks.splice(idx, 1);
  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'Task',
    recordId: removed.id,
    action: 'DELETE_TASK',
    previousValue: { taskName: removed.taskName, project: removed.project },
    newValue: null,
    siteId: removed.siteId,
    projectId: removed.projectId,
  });

  return res.json({ ok: true });
});

/**
 * Bulk import validated rows parsed from Excel workbook via SheetJS.
 * Supports targeting a particular Site and/or Project and appending or merging into existing records.
 */
router.post('/tasks/import', authenticate, requirePermission(PERMISSIONS.MANAGE_PROJECTS_TASKS), (req, res) => {
  const store = getStore();
  const {
    rows = [],
    targetSiteId = 'AUTO',
    targetProjectId = 'AUTO',
    duplicatePolicy = 'skip',
  } = req.body || {};

  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'No validated rows provided for import.' });
  }

  const explicitSite =
    targetSiteId && targetSiteId !== 'AUTO'
      ? store.sites.find((s) => s.id === targetSiteId)
      : null;
  if (targetSiteId && targetSiteId !== 'AUTO' && !explicitSite) {
    return res.status(400).json({ error: 'Selected Target Site was not found.' });
  }

  const explicitProject =
    targetProjectId && targetProjectId !== 'AUTO'
      ? store.projects.find((p) => p.id === targetProjectId)
      : null;
  if (targetProjectId && targetProjectId !== 'AUTO' && !explicitProject) {
    return res.status(400).json({ error: 'Selected Target Project was not found.' });
  }

  let importedCount = 0;
  let updatedCount = 0;
  let skippedDuplicates = 0;

  rows.forEach((row) => {
    const targetSite =
      explicitSite ||
      (explicitProject ? store.sites.find((s) => s.id === explicitProject.siteId) : null) ||
      store.sites.find((s) => s.id === row.siteId) ||
      store.sites.find((s) => s.name.toLowerCase() === String(row.siteName || '').trim().toLowerCase()) ||
      store.sites[0];

    let project = explicitProject;
    if (!project) {
      const projectLabel = String(row.project || `${targetSite.name} Imported Plan`).trim();
      project = store.projects.find(
        (p) => p.siteId === targetSite.id && p.name.toLowerCase() === projectLabel.toLowerCase()
      ) || store.projects.find((p) => p.name.toLowerCase() === projectLabel.toLowerCase());

      if (!project) {
        project = {
          id: `proj-${crypto.randomUUID().slice(0, 6)}`,
          name: projectLabel,
          siteId: targetSite.id,
          financialYear: 'FY 26-27',
          status: 'Active',
        };
        store.projects.push(project);
      }
    }

    const existing = store.tasks.find(
      (t) =>
        t.projectId === project.id &&
        t.taskName.trim().toLowerCase() === String(row.taskName || '').trim().toLowerCase()
    );

    if (existing) {
      if (duplicatePolicy === 'update') {
        if (row.taskListName) existing.taskListName = row.taskListName;
        if (row.milestone) existing.milestone = row.milestone;
        if (row.parentTaskName) existing.parentTaskName = row.parentTaskName;
        if (row.taskDescription) existing.taskDescription = row.taskDescription;
        if (row.startDate) existing.startDate = row.startDate;
        if (row.dueDate) existing.dueDate = row.dueDate;
        if (row.priority && VALID_PRIORITIES.includes(row.priority)) existing.priority = row.priority;
        if (row.status && VALID_STATUSES.includes(row.status)) existing.status = row.status;
        if (row.taskOwner) existing.taskOwner = row.taskOwner;
        if (row.reviewer) existing.reviewer = row.reviewer;
        if (row.workHours !== null && row.workHours !== undefined) existing.workHours = row.workHours;
        if (row.percentComplete !== null && row.percentComplete !== undefined) {
          existing.percentComplete = row.percentComplete;
        }
        if (Array.isArray(row.tags) && row.tags.length > 0) existing.tags = row.tags;
        if (row.predecessor) existing.predecessor = row.predecessor;
        updatedCount += 1;
      } else {
        skippedDuplicates += 1;
      }
      return;
    }

    const newTask = {
      id: `tsk-${crypto.randomUUID().slice(0, 6)}`,
      projectId: project.id,
      siteId: project.siteId,
      taskListName: row.taskListName || 'Imported',
      milestone: row.milestone || '',
      taskName: String(row.taskName).trim(),
      parentTaskName: row.parentTaskName || '',
      taskDescription: row.taskDescription || '',
      startDate: row.startDate || null,
      dueDate: row.dueDate || null,
      priority: VALID_PRIORITIES.includes(row.priority) ? row.priority : 'Medium',
      status: VALID_STATUSES.includes(row.status) ? row.status : 'Not Started',
      taskOwner: row.taskOwner || '',
      reviewer: row.reviewer || '',
      workHours: row.workHours ?? null,
      percentComplete: row.percentComplete ?? null,
      tags: Array.isArray(row.tags) ? row.tags : [],
      predecessor: row.predecessor || '',
      project: project.name,
      reviewStatus: 'Not Submitted',
    };
    store.tasks.push(newTask);
    importedCount += 1;
  });

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'ExcelImport',
    recordId: `import-${Date.now()}`,
    action: 'IMPORT_PROJECT_WORKBOOK',
    newValue: {
      importedCount,
      updatedCount,
      skippedDuplicates,
      targetSiteId,
      targetProjectId,
      duplicatePolicy,
    },
    siteId: explicitSite?.id || explicitProject?.siteId || null,
    projectId: explicitProject?.id || null,
  });

  return res.json({ importedCount, updatedCount, skippedDuplicates });
});

export default router;
