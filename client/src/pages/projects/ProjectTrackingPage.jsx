import React, { useCallback, useEffect, useState } from 'react';
import {
  FolderKanban,
  Plus,
  Search,
  Upload,
  Table2,
  Columns3,
  Flag,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Edit3,
  ClipboardCheck,
  GitBranch,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import { formatDate, getStatusVariant } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import SiteProjectExcelImportModal from '../../components/modals/SiteProjectExcelImportModal';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

const STATUSES = ['Not Started', 'In Progress', 'Completed', 'On Hold'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const PAGE_SIZE = 8;

const EMPTY_TASK_FORM = {
  projectId: '',
  taskListName: '1. Site survey',
  milestone: '',
  taskName: '',
  parentTaskName: '',
  taskDescription: '',
  startDate: '',
  dueDate: '',
  priority: 'Medium',
  status: 'Not Started',
  taskOwner: '',
  reviewer: '',
  workHours: '',
  percentComplete: '',
  tags: '',
  predecessor: '',
};

export default function ProjectTrackingPage() {
  const { user } = useAuth();
  const isTeam = user?.role === ROLES.TEAM;
  const isStaff = user?.role === ROLES.SITE_STAFF;

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Views & Filters
  const [viewMode, setViewMode] = useState('table'); // table | kanban | milestones | calendar
  const [filters, setFilters] = useState({
    siteId: 'ALL',
    projectId: 'ALL',
    status: 'ALL',
    priority: 'ALL',
    search: '',
    overdueOnly: false,
  });
  const [sortBy, setSortBy] = useState('dueDate');
  const [page, setPage] = useState(1);

  // Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Review Modal
  const [reviewTask, setReviewTask] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Project Modal
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', siteId: '' });

  // Excel Import Modal
  const [importOpen, setImportOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        siteId: filters.siteId,
        projectId: filters.projectId,
        status: filters.status,
        priority: filters.priority,
        search: filters.search,
        overdueOnly: String(filters.overdueOnly),
      });
      const [projRes, taskRes, siteRes] = await Promise.all([
        apiFetch('/pm/projects'),
        apiFetch(`/pm/tasks?${params.toString()}`),
        apiFetch('/sites'),
      ]);
      setProjects(projRes.projects || []);
      setTasks(taskRes.tasks || []);
      setMilestones(taskRes.milestones || []);
      setSites(siteRes.sites || []);
    } catch (err) {
      setError(err.message || 'Unable to load project tracking data.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sortedTasks = [...tasks].sort((a, b) => {
    if (sortBy === 'dueDate') {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (sortBy === 'priority') {
      const rank = { High: 0, Medium: 1, Low: 2 };
      return (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3);
    }
    return a.taskName.localeCompare(b.taskName);
  });

  const totalPages = Math.max(1, Math.ceil(sortedTasks.length / PAGE_SIZE));
  const pagedTasks = sortedTasks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateTask = () => {
    setEditingTask(null);
    setFormError('');
    setTaskForm({
      ...EMPTY_TASK_FORM,
      projectId: projects[0]?.id || '',
    });
    setTaskModalOpen(true);
  };

  const openEditTask = (t) => {
    setEditingTask(t);
    setFormError('');
    setTaskForm({
      projectId: t.projectId,
      taskListName: t.taskListName || '',
      milestone: t.milestone || '',
      taskName: t.taskName || '',
      parentTaskName: t.parentTaskName || '',
      taskDescription: t.taskDescription || '',
      startDate: t.startDate || '',
      dueDate: t.dueDate || '',
      priority: t.priority || 'Medium',
      status: t.status || 'Not Started',
      taskOwner: t.taskOwner || '',
      reviewer: t.reviewer || '',
      workHours: t.workHours ?? '',
      percentComplete: t.percentComplete ?? '',
      tags: (t.tags || []).join('; '),
      predecessor: t.predecessor || '',
    });
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingTask) {
        await apiFetch(`/pm/tasks/${editingTask.id}`, {
          method: 'PATCH',
          body: JSON.stringify(taskForm),
        });
      } else {
        await apiFetch('/pm/tasks', {
          method: 'POST',
          body: JSON.stringify(taskForm),
        });
      }
      setTaskModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (task, nextStatus) => {
    await apiFetch(`/pm/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadData();
  };

  const handleSubmitForReview = async (task) => {
    await apiFetch(`/pm/tasks/${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ submitForReview: true }),
    });
    await loadData();
  };

  const handleReviewDecision = async (decision) => {
    if (!reviewTask) return;
    await apiFetch(`/pm/tasks/${reviewTask.id}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, notes: reviewNotes }),
    });
    setReviewTask(null);
    setReviewNotes('');
    await loadData();
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    await apiFetch(`/pm/tasks/${deleteTarget.id}`, { method: 'DELETE' });
    setDeleteTarget(null);
    await loadData();
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    await apiFetch('/pm/projects', {
      method: 'POST',
      body: JSON.stringify(newProject),
    });
    setProjectModalOpen(false);
    setNewProject({ name: '', siteId: '' });
    await loadData();
  };

  if (loading && tasks.length === 0) {
    return <LoadingState label="Loading 16-column projects, milestones, and tasks..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">Project &amp; Task Management</h1>
          <p className="text-xs text-ink-muted mt-1">
            Full 16-column workbook parity, parent-child hierarchy, predecessor cycle detection,
            milestones, and reviewer sign-off.
          </p>
        </div>

        {isTeam && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-forest"
            >
              <Upload className="w-3.5 h-3.5 text-forest" />
              Import Excel
            </button>
            <button
              type="button"
              onClick={() => {
                setNewProject({ name: '', siteId: sites[0]?.id || '' });
                setProjectModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-forest"
            >
              <FolderKanban className="w-3.5 h-3.5 text-forest" />
              New Project
            </button>
            <button
              type="button"
              onClick={openCreateTask}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark"
            >
              <Plus className="w-3.5 h-3.5" />
              New Task
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Project Directory Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((p) => (
          <div
            key={p.id}
            onClick={() => {
              setFilters((f) => ({ ...f, projectId: f.projectId === p.id ? 'ALL' : p.id }));
              setPage(1);
            }}
            className={`cursor-pointer p-4 rounded-xl border transition-all bg-surface ${
              filters.projectId === p.id ? 'border-forest ring-1 ring-forest' : 'border-line hover:border-forest/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <Badge variant="forest">{p.city}</Badge>
              <span className="text-[11px] text-ink-muted">{p.milestonesCount} milestones</span>
            </div>
            <h2 className="text-sm font-bold text-ink mt-2 truncate">{p.name}</h2>
            <p className="text-xs text-ink-muted truncate">{p.siteName}</p>
            <div className="mt-3 pt-2.5 border-t border-line flex items-center justify-between text-xs">
              <span>
                {p.completedTasks}/{p.totalTasks} done · {p.pendingTasks} pending
              </span>
              {p.overdueTasks > 0 ? (
                <Badge variant="error">{p.overdueTasks} overdue</Badge>
              ) : (
                <Badge variant="success">On track</Badge>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Filters & View Switcher */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, search: e.target.value }));
                  setPage(1);
                }}
                placeholder="Search task, owner, tags..."
                className="pl-8 pr-3 py-1.5 text-xs bg-canvas border border-line rounded-lg w-48 focus:outline-none focus:border-forest"
              />
            </div>

            <select
              value={filters.siteId}
              onChange={(e) => {
                setFilters((f) => ({ ...f, siteId: e.target.value }));
                setPage(1);
              }}
              className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
            >
              <option value="ALL">All Permitted Sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => {
                setFilters((f) => ({ ...f, status: e.target.value }));
                setPage(1);
              }}
              className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
            >
              <option value="ALL">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={filters.priority}
              onChange={(e) => {
                setFilters((f) => ({ ...f, priority: e.target.value }));
                setPage(1);
              }}
              className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
            >
              <option value="ALL">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink px-2">
              <input
                type="checkbox"
                checked={filters.overdueOnly}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, overdueOnly: e.target.checked }));
                  setPage(1);
                }}
                className="accent-forest"
              />
              Overdue Only
            </label>
          </div>

          <div className="flex items-center gap-1.5 bg-canvas p-1 rounded-lg border border-line self-start">
            {[
              { id: 'table', label: 'Table', icon: Table2 },
              { id: 'kanban', label: 'Kanban', icon: Columns3 },
              { id: 'milestones', label: 'Milestones', icon: Flag },
              { id: 'calendar', label: 'Calendar', icon: CalendarDays },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    viewMode === tab.id ? 'bg-forest text-white' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* VIEW 1: 16-Column Table */}
      {viewMode === 'table' && (
        <Card
          title={`Tasks (${sortedTasks.length})`}
          subtitle="Displays all 16 source Excel columns with hierarchy, dependencies & review status"
          action={
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
            >
              <option value="dueDate">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
              <option value="taskName">Sort: Task Name</option>
            </select>
          }
          noPadding
        >
          {pagedTasks.length === 0 ? (
            <EmptyState title="No tasks match the filters" />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-canvas border-b border-line text-ink-muted uppercase">
                    <tr>
                      <th className="px-3 py-3">Task List</th>
                      <th className="px-3 py-3">Milestone</th>
                      <th className="px-3 py-3">Task Name</th>
                      <th className="px-3 py-3">Parent Task</th>
                      <th className="px-3 py-3">Task Description</th>
                      <th className="px-3 py-3">Start Date</th>
                      <th className="px-3 py-3">Due Date</th>
                      <th className="px-3 py-3">Priority</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Owner</th>
                      <th className="px-3 py-3">Reviewer</th>
                      <th className="px-3 py-3">Hours</th>
                      <th className="px-3 py-3">% Comp</th>
                      <th className="px-3 py-3">Tags</th>
                      <th className="px-3 py-3">Predecessor</th>
                      <th className="px-3 py-3">Project</th>
                      <th className="px-3 py-3">Review</th>
                      {(isTeam || isStaff) && <th className="px-3 py-3">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {pagedTasks.map((t) => (
                      <tr key={t.id} className="hover:bg-canvas/60">
                        <td className="px-3 py-2.5 text-ink-muted">{t.taskListName}</td>
                        <td className="px-3 py-2.5">{t.milestone || '—'}</td>
                        <td className="px-3 py-2.5 font-semibold text-ink">
                          {t.parentTaskName && <span className="text-ink-muted mr-1">↳</span>}
                          {t.taskName}
                        </td>
                        <td className="px-3 py-2.5 text-ink-muted">{t.parentTaskName || '—'}</td>
                        <td className="px-3 py-2.5 max-w-[200px] truncate text-ink-muted" title={t.taskDescription}>
                          {t.taskDescription || '—'}
                        </td>
                        <td className="px-3 py-2.5">{formatDate(t.startDate)}</td>
                        <td className="px-3 py-2.5">
                          <span className={t.isOverdue ? 'text-red-700 font-semibold' : ''}>
                            {formatDate(t.dueDate)}
                          </span>
                          {t.isOverdue && <Badge variant="error" className="ml-1">Overdue</Badge>}
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant={t.priority === 'High' ? 'error' : t.priority === 'Medium' ? 'warning' : 'neutral'}>
                            {t.priority}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant={getStatusVariant(t.status)}>{t.status}</Badge>
                        </td>
                        <td className="px-3 py-2.5">{t.taskOwner || '—'}</td>
                        <td className="px-3 py-2.5">{t.reviewer || '—'}</td>
                        <td className="px-3 py-2.5">{t.workHours ?? '—'}</td>
                        <td className="px-3 py-2.5">
                          {t.percentComplete !== null && t.percentComplete !== undefined ? `${t.percentComplete}%` : '—'}
                        </td>
                        <td className="px-3 py-2.5">{(t.tags || []).join('; ') || '—'}</td>
                        <td className="px-3 py-2.5">
                          {t.predecessor ? (
                            <span className="inline-flex items-center gap-1 text-forest">
                              <GitBranch className="w-3 h-3" />
                              {t.predecessor}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-ink-muted">{t.project}</td>
                        <td className="px-3 py-2.5">
                          <Badge variant={getStatusVariant(t.reviewStatus)}>{t.reviewStatus}</Badge>
                        </td>
                        {(isTeam || isStaff) && (
                          <td className="px-3 py-2.5 flex items-center gap-1.5">
                            {isTeam && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditTask(t)}
                                  className="p-1 text-ink-muted hover:text-forest"
                                  title="Edit task"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReviewTask(t);
                                    setReviewNotes('');
                                  }}
                                  className="p-1 text-ink-muted hover:text-forest"
                                  title="Review task"
                                >
                                  <ClipboardCheck className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(t)}
                                  className="p-1 text-ink-muted hover:text-red-700"
                                  title="Delete task"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            {isStaff && t.reviewStatus !== 'Approved' && (
                              <button
                                type="button"
                                onClick={() => handleSubmitForReview(t)}
                                className="px-2 py-1 rounded bg-forest-light text-forest font-semibold hover:bg-forest hover:text-white"
                              >
                                Submit Review
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="px-4 py-3 border-t border-line flex items-center justify-between text-xs text-ink-muted">
                <span>
                  Page {page} of {totalPages} ({sortedTasks.length} tasks)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1 rounded border border-line disabled:opacity-40 hover:bg-canvas"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 rounded border border-line disabled:opacity-40 hover:bg-canvas"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </Card>
      )}

      {/* VIEW 2: Kanban */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUSES.map((status) => {
            const colTasks = sortedTasks.filter((t) => t.status === status);
            return (
              <div key={status} className="bg-surface border border-line rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-line">
                  <span className="text-xs font-bold text-ink">{status}</span>
                  <Badge variant={getStatusVariant(status)}>{colTasks.length}</Badge>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div key={t.id} className="p-3 rounded-lg bg-canvas border border-line space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <Badge variant={t.priority === 'High' ? 'error' : 'neutral'}>{t.priority}</Badge>
                        {t.isOverdue && <Badge variant="error">Overdue</Badge>}
                      </div>
                      <p className="text-xs font-bold text-ink">{t.taskName}</p>
                      <p className="text-[11px] text-ink-muted">{t.siteName}</p>
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span>{t.taskOwner || 'Unassigned'}</span>
                        <span>{formatDate(t.dueDate)}</span>
                      </div>
                      {isTeam && (
                        <select
                          value={t.status}
                          onChange={(e) => handleQuickStatus(t, e.target.value)}
                          className="w-full text-[11px] bg-surface border border-line rounded px-2 py-1"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              Move to: {s}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <p className="text-xs text-ink-muted text-center py-4">No tasks</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: Milestones */}
      {viewMode === 'milestones' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {milestones.map((m) => (
            <Card key={`${m.project}-${m.name}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-ink-muted">{m.siteName} · {m.project}</p>
                  <h3 className="text-base font-bold text-ink mt-0.5">{m.name}</h3>
                </div>
                {m.delayed ? (
                  <Badge variant="error">
                    <AlertTriangle className="w-3 h-3" /> Delayed
                  </Badge>
                ) : (
                  <Badge variant="success">
                    <CheckCircle2 className="w-3 h-3" /> On Schedule
                  </Badge>
                )}
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span>{m.completedTasks} of {m.totalTasks} tasks complete ({m.incompleteTasks} remaining)</span>
                  <span className="font-bold">{m.completionPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-canvas overflow-hidden border border-line">
                  <div className="h-full bg-forest" style={{ width: `${m.completionPct}%` }} />
                </div>
                <p className="text-[11px] text-ink-muted mt-2">
                  Target Due Date: {formatDate(m.targetDueDate)} · Overdue tasks: {m.overdueTasks}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* VIEW 4: Calendar (Scheduled by Due Date) */}
      {viewMode === 'calendar' && (
        <Card title="Task Schedule by Due Date" subtitle="Grouped chronologically (tasks without due dates listed separately)">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase text-ink-muted">Scheduled Due Dates</h3>
              {sortedTasks
                .filter((t) => t.dueDate)
                .map((t) => (
                  <div key={t.id} className="p-3 rounded-lg border border-line flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-ink">{t.taskName}</p>
                      <p className="text-[11px] text-ink-muted">{t.siteName} · {t.milestone}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs font-semibold ${t.isOverdue ? 'text-red-700' : 'text-ink'}`}>
                        {formatDate(t.dueDate)}
                      </p>
                      <Badge variant={getStatusVariant(t.status)}>{t.status}</Badge>
                    </div>
                  </div>
                ))}
            </div>
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase text-ink-muted">Unscheduled (Blank Due Date)</h3>
              {sortedTasks
                .filter((t) => !t.dueDate)
                .map((t) => (
                  <div key={t.id} className="p-3 rounded-lg border border-line bg-canvas/60 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-ink">{t.taskName}</p>
                      <p className="text-[11px] text-ink-muted">{t.siteName}</p>
                    </div>
                    <Badge variant={getStatusVariant(t.status)}>{t.status}</Badge>
                  </div>
                ))}
            </div>
          </div>
        </Card>
      )}

      {/* Create/Edit Task Modal */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? 'Edit Task' : 'Create New Task'}
        subtitle="Preserves all 16 workbook fields and validates parent/predecessor cycles"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveTask} className="space-y-3 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800">{formError}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Project *</label>
              <select
                required
                disabled={Boolean(editingTask)}
                value={taskForm.projectId}
                onChange={(e) => setTaskForm((f) => ({ ...f, projectId: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Task List Name</label>
              <input
                type="text"
                value={taskForm.taskListName}
                onChange={(e) => setTaskForm((f) => ({ ...f, taskListName: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Task Name *</label>
              <input
                type="text"
                required
                value={taskForm.taskName}
                onChange={(e) => setTaskForm((f) => ({ ...f, taskName: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Milestone</label>
              <input
                type="text"
                value={taskForm.milestone}
                onChange={(e) => setTaskForm((f) => ({ ...f, milestone: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Parent Task Name</label>
              <input
                type="text"
                value={taskForm.parentTaskName}
                onChange={(e) => setTaskForm((f) => ({ ...f, parentTaskName: e.target.value }))}
                placeholder="Leave blank if top-level"
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Predecessor Task Name</label>
              <input
                type="text"
                value={taskForm.predecessor}
                onChange={(e) => setTaskForm((f) => ({ ...f, predecessor: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Start Date</label>
              <input
                type="date"
                value={taskForm.startDate}
                onChange={(e) => setTaskForm((f) => ({ ...f, startDate: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Due Date</label>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Priority</label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Status</label>
              <select
                value={taskForm.status}
                onChange={(e) => setTaskForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Task Owner</label>
              <input
                type="text"
                value={taskForm.taskOwner}
                onChange={(e) => setTaskForm((f) => ({ ...f, taskOwner: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Reviewer</label>
              <input
                type="text"
                value={taskForm.reviewer}
                onChange={(e) => setTaskForm((f) => ({ ...f, reviewer: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Work Hours</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={taskForm.workHours}
                onChange={(e) => setTaskForm((f) => ({ ...f, workHours: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">% Complete</label>
              <input
                type="number"
                min="0"
                max="100"
                value={taskForm.percentComplete}
                onChange={(e) => setTaskForm((f) => ({ ...f, percentComplete: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Tags (semicolon separated)</label>
            <input
              type="text"
              value={taskForm.tags}
              onChange={(e) => setTaskForm((f) => ({ ...f, tags: e.target.value }))}
              placeholder="survey; soil"
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Task Description</label>
            <textarea
              rows={2}
              value={taskForm.taskDescription}
              onChange={(e) => setTaskForm((f) => ({ ...f, taskDescription: e.target.value }))}
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="px-4 py-2 border border-line rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-forest text-white rounded-lg font-semibold"
            >
              {saving ? 'Saving...' : 'Save Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Decision Modal */}
      <Modal
        open={Boolean(reviewTask)}
        onClose={() => setReviewTask(null)}
        title={`Review Task: ${reviewTask?.taskName || ''}`}
        subtitle="Approving marks the task Completed; Requesting Correction returns it to In Progress"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Reviewer Notes</label>
            <textarea
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Enter approval remarks or required corrections..."
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => handleReviewDecision('Correction Required')}
              className="px-3.5 py-2 rounded-lg bg-amber-600 text-white font-semibold"
            >
              Request Correction
            </button>
            <button
              type="button"
              onClick={() => handleReviewDecision('Approved')}
              className="px-3.5 py-2 rounded-lg bg-forest text-white font-semibold"
            >
              Approve Task
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Task Deletion"
        subtitle="Audit history will remain preserved in Activity History"
      >
        <div className="space-y-4 text-xs">
          <p>
            Are you sure you want to delete <strong>{deleteTarget?.taskName}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-3.5 py-2 border border-line rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteTask}
              className="px-3.5 py-2 bg-red-700 text-white rounded-lg font-semibold"
            >
              Delete Task
            </button>
          </div>
        </div>
      </Modal>

      {/* New Project Modal */}
      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title="Create New Project"
      >
        <form onSubmit={handleCreateProject} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Project Name *</label>
            <input
              type="text"
              required
              value={newProject.name}
              onChange={(e) => setNewProject((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Site *</label>
            <select
              required
              value={newProject.siteId}
              onChange={(e) => setNewProject((p) => ({ ...p, siteId: e.target.value }))}
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.city})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProjectModalOpen(false)}
              className="px-4 py-2 border border-line rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-forest text-white rounded-lg font-semibold">
              Create Project
            </button>
          </div>
        </form>
      </Modal>

      <SiteProjectExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        defaultSiteId={filters.siteId !== 'ALL' ? filters.siteId : 'AUTO'}
        defaultProjectId={filters.projectId !== 'ALL' ? filters.projectId : 'AUTO'}
        defaultDataType="project"
        onImported={loadData}
      />
    </div>
  );
}
