import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  ShieldAlert,
  SlidersHorizontal,
  Camera,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import { formatDate, formatDateTime, formatINR, getStatusVariant } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import SiteProjectExcelImportModal from '../../components/modals/SiteProjectExcelImportModal';

const TABS = [
  'Overview',
  'Projects',
  'Tasks',
  'Budget',
  'Field Reports',
  'Plant Losses',
  'Maintenance',
  'Site Issues',
  'Photographs',
  'Activity History',
];

export default function SiteDetailPage() {
  const { siteId } = useParams();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('Overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [configOpen, setConfigOpen] = useState(false);
  const [excelImportOpen, setExcelImportOpen] = useState(false);
  const [configForm, setConfigForm] = useState({ stage: '', description: '', latitude: '', longitude: '' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadSite = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/sites/${siteId}`);
      setData(res);
      setConfigForm({
        stage: res.site.stage || '',
        description: res.site.description || '',
        latitude: res.site.coordinates?.latitude ?? '',
        longitude: res.site.coordinates?.longitude ?? '',
      });
    } catch (err) {
      setError(err.message || 'Unable to load site details.');
    } finally {
      setLoading(false);
    }
  }, [siteId]);

  useEffect(() => {
    loadSite();
  }, [loadSite]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      await apiFetch(`/sites/${siteId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          stage: configForm.stage,
          description: configForm.description,
          latitude: configForm.latitude === '' ? null : Number(configForm.latitude),
          longitude: configForm.longitude === '' ? null : Number(configForm.longitude),
        }),
      });
      setConfigOpen(false);
      await loadSite();
    } catch (err) {
      setSaveError(err.message || 'Unable to save site settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading site operational dossier..." />;

  if (error) {
    return (
      <Card>
        <div className="flex flex-col items-center text-center py-8 gap-3">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-700 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-ink">Site Access Denied or Unavailable</h2>
          <p className="text-sm text-ink-muted max-w-md">{error}</p>
          <Link
            to="/sites"
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Permitted Sites
          </Link>
        </div>
      </Card>
    );
  }

  const { site, progress, projects, tasks, budgetLines, fieldReports, photographs, partners, activityLogs } = data;
  const visibleTabs = user?.role === ROLES.SITE_STAFF ? TABS.filter((t) => t !== 'Budget') : TABS;

  const filterReports = (type) => fieldReports.filter((r) => r.type === type);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link to="/sites" className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sites Directory
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-ink">{site.name}</h1>
            <Badge variant="forest">
              <MapPin className="w-3 h-3" />
              {site.city}
            </Badge>
            <Badge variant="neutral">{site.code}</Badge>
          </div>
          <p className="text-xs text-ink-muted mt-1">{site.description}</p>
        </div>

        {user?.role === ROLES.TEAM && (
          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => setExcelImportOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-forest text-white hover:bg-forest-dark text-xs font-semibold"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Upload Excel to This Site
            </button>
            <button
              type="button"
              onClick={() => setConfigOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-line bg-surface hover:border-forest text-xs font-semibold text-ink"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-forest" />
              Configure Site Profile
            </button>
          </div>
        )}
      </div>

      {/* 10-Tab Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-line">
        {visibleTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3.5 py-2 rounded-t-lg text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-forest text-forest bg-surface'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Site Profile & Progress" className="lg:col-span-2">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Current Stage</dt>
                <dd className="font-semibold text-ink mt-0.5">{site.stage}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Configured Coordinates</dt>
                <dd className="font-semibold text-ink mt-0.5">
                  {site.coordinates?.configured
                    ? `${site.coordinates.latitude}, ${site.coordinates.longitude}`
                    : 'Not configured (pending site survey)'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Project Progress ({progress.method})</dt>
                <dd className="font-semibold text-ink mt-0.5">
                  {progress.percent !== null ? `${progress.percent}%` : 'Pending source % values'}
                </dd>
                <p className="text-[11px] text-ink-muted mt-0.5">{progress.note}</p>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Associated Partners</dt>
                <dd className="flex flex-wrap gap-1.5 mt-1">
                  {partners.length === 0 ? (
                    <span className="text-xs text-ink-muted">None mapped</span>
                  ) : (
                    partners.map((p) => (
                      <Badge key={p.id} variant="forest">
                        {p.name}
                      </Badge>
                    ))
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Operational Snapshot">
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-leaf" /> Completed Tasks
                </span>
                <span className="font-bold">
                  {tasks.filter((t) => t.status === 'Completed').length} / {tasks.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" /> Overdue Tasks
                </span>
                <span className="font-bold text-red-700">
                  {tasks.filter((t) => t.isOverdue).length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-forest" /> Visible Photographs
                </span>
                <span className="font-bold">{photographs.length}</span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'Projects' && (
        <Card title="Site Projects" subtitle="Projects linked to this corridor site">
          {projects.length === 0 ? (
            <EmptyState title="No projects yet" />
          ) : (
            <div className="space-y-3">
              {projects.map((p) => (
                <div key={p.id} className="p-4 rounded-lg border border-line flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-ink">{p.name}</p>
                    <p className="text-xs text-ink-muted">{p.financialYear}</p>
                  </div>
                  <Badge variant="success">{p.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'Tasks' && (
        <Card title="Site Tasks (16-Column Workbook Structure)" noPadding>
          {tasks.length === 0 ? (
            <EmptyState title="No tasks recorded" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-canvas border-b border-line text-ink-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Task List</th>
                    <th className="px-4 py-3">Milestone</th>
                    <th className="px-4 py-3">Task Name</th>
                    <th className="px-4 py-3">Parent</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">% Complete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {tasks.map((t) => (
                    <tr key={t.id} className="hover:bg-canvas/50">
                      <td className="px-4 py-2.5 text-ink-muted">{t.taskListName}</td>
                      <td className="px-4 py-2.5">{t.milestone}</td>
                      <td className="px-4 py-2.5 font-semibold text-ink">{t.taskName}</td>
                      <td className="px-4 py-2.5 text-ink-muted">{t.parentTaskName || '—'}</td>
                      <td className="px-4 py-2.5">
                        {formatDate(t.dueDate)}
                        {t.isOverdue && <Badge variant="error" className="ml-1.5">Overdue</Badge>}
                      </td>
                      <td className="px-4 py-2.5">{t.priority}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant={getStatusVariant(t.status)}>{t.status}</Badge>
                      </td>
                      <td className="px-4 py-2.5">{t.taskOwner}</td>
                      <td className="px-4 py-2.5">
                        {t.percentComplete !== null && t.percentComplete !== undefined
                          ? `${t.percentComplete}%`
                          : 'Blank'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'Budget' && (
        <Card title="Site Budget Lines (FY 2026–27)" noPadding>
          {budgetLines.length === 0 ? (
            <EmptyState title="No budget lines mapped" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-canvas border-b border-line text-ink-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Funding Route</th>
                    <th className="px-4 py-3">Budget Head</th>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Annual Budget</th>
                    <th className="px-4 py-3 text-right">On Calendar</th>
                    <th className="px-4 py-3 text-right">Spent So Far</th>
                    <th className="px-4 py-3 text-right">Utilisation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {budgetLines.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <Badge variant={b.fundingRoute === 'Direct' ? 'forest' : 'info'}>
                          {b.fundingRoute}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">{b.budgetHead}</td>
                      <td className="px-4 py-3 font-semibold text-ink">{b.item}</td>
                      <td className="px-4 py-3">{b.status || '—'}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatINR(b.metrics.annualBudget)}</td>
                      <td className="px-4 py-3 text-right">{formatINR(b.metrics.onCalendar)}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatINR(b.metrics.spentSoFar)}</td>
                      <td className="px-4 py-3 text-right">
                        <Badge variant={b.metrics.isOverspent ? 'error' : 'neutral'}>
                          {b.metrics.utilisationPct}%
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {['Field Reports', 'Plant Losses', 'Maintenance', 'Site Issues'].includes(activeTab) && (
        <Card title={activeTab} subtitle="Structured ground-level entries">
          {(() => {
            const list =
              activeTab === 'Field Reports'
                ? fieldReports
                : activeTab === 'Plant Losses'
                ? filterReports('PLANT_LOSS')
                : activeTab === 'Maintenance'
                ? filterReports('MAINTENANCE')
                : filterReports('SITE_ISSUE');

            if (list.length === 0) {
              return <EmptyState title={`No ${activeTab.toLowerCase()} recorded`} />;
            }

            return (
              <div className="space-y-3">
                {list.map((r) => (
                  <div key={r.id} className="p-4 rounded-lg border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-ink">{r.title}</p>
                        <Badge variant="neutral">{r.type.replace('_', ' ')}</Badge>
                      </div>
                      <p className="text-xs text-ink-muted mt-1">{r.description}</p>
                      <p className="text-[11px] text-ink-muted mt-1">
                        By {r.submittedByName} · {formatDateTime(r.observedAt)}
                      </p>
                    </div>
                    <Badge variant={getStatusVariant(r.status)}>{r.status}</Badge>
                  </div>
                ))}
              </div>
            );
          })()}
        </Card>
      )}

      {activeTab === 'Photographs' && (
        <Card title="Site Photographs" subtitle="Displays timestamp and GPS verification status honestly">
          {photographs.length === 0 ? (
            <EmptyState icon={Camera} title="No photographs visible for this site" />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {photographs.map((pho) => (
                <div key={pho.id} className="rounded-xl border border-line bg-canvas/40 overflow-hidden">
                  {(pho.storageRef?.startsWith('/images/') || pho.storageRef?.startsWith('data:image/')) && (
                    <img
                      src={pho.storageRef}
                      alt={pho.caption}
                      className="w-full h-44 object-cover border-b border-line"
                    />
                  )}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={pho.approved ? 'success' : 'warning'}>
                        {pho.approved ? 'Approved Photo' : 'Pending Approval'}
                      </Badge>
                      <Badge variant={pho.locationStatus === 'GPS_CAPTURED' ? 'success' : 'neutral'}>
                        {pho.locationStatus === 'GPS_CAPTURED'
                          ? `GPS: ${pho.latitude?.toFixed(4)}, ${pho.longitude?.toFixed(4)}`
                          : 'GPS Unavailable'}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-ink">{pho.caption}</p>
                    <p className="text-xs text-ink-muted">
                      Captured: {formatDateTime(pho.capturedAt)} · By {pho.staffName}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'Activity History' && (
        <Card title="Site Activity History" subtitle="Immutable audit trail for this site">
          {activityLogs.length === 0 ? (
            <EmptyState title="No audit logs for this site" />
          ) : (
            <div className="space-y-2.5">
              {activityLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-lg border border-line flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-ink">{log.action.replace(/_/g, ' ')}</span>
                    <span className="text-ink-muted">
                      {' '}
                      · {log.userName} ({log.userRole})
                    </span>
                  </div>
                  <span className="text-ink-muted">{formatDateTime(log.timestamp)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title="Configure Site Profile"
        subtitle="Update site stage, description, or verified coordinates (audited)"
      >
        <form onSubmit={handleSaveConfig} className="space-y-4">
          {saveError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-2.5 rounded-lg">
              {saveError}
            </p>
          )}
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Current Stage</label>
            <input
              type="text"
              required
              value={configForm.stage}
              onChange={(e) => setConfigForm((f) => ({ ...f, stage: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-line rounded-lg bg-canvas focus:outline-none focus:border-forest"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Description</label>
            <textarea
              rows={3}
              value={configForm.description}
              onChange={(e) => setConfigForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-line rounded-lg bg-canvas focus:outline-none focus:border-forest"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Latitude (optional)</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 18.954"
                value={configForm.latitude}
                onChange={(e) => setConfigForm((f) => ({ ...f, latitude: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-line rounded-lg bg-canvas focus:outline-none focus:border-forest"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Longitude (optional)</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 72.805"
                value={configForm.longitude}
                onChange={(e) => setConfigForm((f) => ({ ...f, longitude: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-line rounded-lg bg-canvas focus:outline-none focus:border-forest"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              className="px-4 py-2 text-xs font-semibold border border-line rounded-lg hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold bg-forest text-white rounded-lg hover:bg-forest-dark disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <SiteProjectExcelImportModal
        open={excelImportOpen}
        onClose={() => setExcelImportOpen(false)}
        defaultSiteId={site.id}
        onImported={loadSite}
      />
    </div>
  );
}
