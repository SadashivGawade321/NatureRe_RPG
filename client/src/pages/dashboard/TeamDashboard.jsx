import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trees,
  ClipboardCheck,
  AlertTriangle,
  Wallet,
  CheckCircle2,
  ArrowRight,
  Clock,
  FileSpreadsheet,
} from 'lucide-react';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import SiteProjectExcelImportModal from '../../components/modals/SiteProjectExcelImportModal';
import { formatDate, formatDateTime, formatINR, getStatusVariant } from '../../utils/formatters';

export default function TeamDashboard({ data, onRefresh }) {
  const navigate = useNavigate();
  const { kpis, siteSummaries, lists } = data;
  const [excelImportOpen, setExcelImportOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Managed Sites" value={kpis.totalSites} icon={Trees} onClick={() => navigate('/sites')} />
        <StatCard label="Pending Tasks" value={kpis.pendingTasks} icon={Clock} tone="amber" onClick={() => navigate('/projects')} />
        <StatCard label="Overdue Tasks" value={kpis.overdueTasks} icon={AlertTriangle} tone="red" onClick={() => navigate('/projects')} />
        <StatCard label="Awaiting Review" value={kpis.awaitingReview} icon={ClipboardCheck} tone="amber" onClick={() => navigate('/field-operations')} />
        <StatCard label="Budget Spent" value={formatINR(kpis.actualSpending)} helper={`of ${formatINR(kpis.annualBudget)}`} icon={Wallet} tone="leaf" onClick={() => navigate('/budgets')} />
      </div>

      {/* Quick Operational Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => setExcelImportOpen(true)}
          className="text-left bg-forest text-white rounded-xl p-4 hover:bg-forest-dark transition-colors flex items-center justify-between gap-3 shadow-sm"
        >
          <div>
            <p className="text-sm font-semibold flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" />
              Upload Excel to Site / Project
            </p>
            <p className="text-xs text-emerald-100 mt-0.5">
              Fetch &amp; merge any task or budget workbook
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-emerald-100 shrink-0" />
        </button>
        {[
          { label: 'Assign Ground Staff', to: '/team-access', desc: 'Create staff logins, sites & email credentials' },
          { label: 'Review Field Queue', to: '/field-operations', desc: 'Approve or request corrections on site reports' },
          { label: 'Manage Project Tasks', to: '/projects', desc: 'Track milestones, owners & Excel task structure' },
          { label: 'Partner-Site Mappings', to: '/partners', desc: 'Configure funded site access rules' },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="bg-surface border border-line rounded-xl p-4 hover:border-forest transition-colors flex items-center justify-between gap-3 group"
          >
            <div>
              <p className="text-sm font-semibold text-ink group-hover:text-forest">{item.label}</p>
              <p className="text-xs text-ink-muted mt-0.5">{item.desc}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-forest shrink-0" />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Submissions & Tasks Awaiting Review"
          subtitle="Field reports and tasks pending nature:re Team sign-off"
        >
          {lists.pendingReviewTasks.length === 0 && lists.recentFieldReports.length === 0 ? (
            <EmptyState title="Review queue clear" description="No tasks or field entries are awaiting review." />
          ) : (
            <div className="space-y-2.5">
              {lists.recentFieldReports
                .filter((r) => ['Submitted', 'Under Review'].includes(r.status))
                .map((r) => (
                  <div key={r.id} className="p-3 rounded-lg border border-line flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">{r.title}</p>
                      <p className="text-xs text-ink-muted">
                        {r.type.replace('_', ' ')} · By {r.submittedByName}
                      </p>
                    </div>
                    <Badge variant={getStatusVariant(r.status)}>{r.status}</Badge>
                  </div>
                ))}
              {lists.pendingReviewTasks.map((t) => (
                <div key={t.id} className="p-3 rounded-lg border border-line flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">{t.taskName}</p>
                    <p className="text-xs text-ink-muted">
                      {t.project} · Reviewer: {t.reviewer}
                    </p>
                  </div>
                  <Badge variant="warning">Pending Review</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Recent Audit Activity" subtitle="Latest tracked changes across sites">
          <div className="space-y-2.5">
            {lists.recentActivities.map((log) => (
              <div key={log.id} className="p-3 rounded-lg border border-line bg-canvas/50 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-ink">{log.action.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-ink-muted">
                    {log.userName} · {log.recordType} ({log.recordId})
                  </p>
                </div>
                <span className="text-[11px] text-ink-muted shrink-0">
                  {formatDateTime(log.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Site Quick Directory */}
      <Card title="All Six Green Corridor Sites" subtitle="Operational status snapshot">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {siteSummaries.map((site) => (
            <Link
              key={site.id}
              to={`/sites/${site.id}`}
              className="p-4 rounded-xl border border-line hover:border-forest transition-all bg-canvas/30"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="neutral">{site.city}</Badge>
                <span className="text-xs font-mono text-ink-muted">{site.code}</span>
              </div>
              <h3 className="text-sm font-bold text-ink mt-2">{site.name}</h3>
              <p className="text-xs text-forest font-medium mt-0.5">{site.stage}</p>
              <div className="mt-3 pt-3 border-t border-line flex items-center justify-between text-xs text-ink-muted">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-leaf" />
                  {site.taskStats.completed}/{site.taskStats.total} tasks
                </span>
                <span>{site.openIssuesCount} open issues</span>
              </div>
            </Link>
          ))}
        </div>
      </Card>

      <SiteProjectExcelImportModal
        open={excelImportOpen}
        onClose={() => setExcelImportOpen(false)}
        onImported={onRefresh}
      />
    </div>
  );
}
