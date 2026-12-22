import React from 'react';
import { Link } from 'react-router-dom';
import {
  Trees,
  ClipboardCheck,
  Camera,
  AlertTriangle,
  Wrench,
  Sprout,
  WifiOff,
  CheckCircle2,
} from 'lucide-react';
import { useNetwork } from '../../context/NetworkContext';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import { formatDateTime, getStatusVariant } from '../../utils/formatters';

export default function SiteStaffDashboard({ data }) {
  const { isOnline, pendingSyncCount } = useNetwork();
  const { kpis, siteSummaries, lists } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Assigned Sites" value={kpis.totalSites} icon={Trees} />
        <StatCard label="Assigned Tasks" value={kpis.pendingTasks} helper={`${kpis.overdueTasks} overdue`} icon={ClipboardCheck} tone="amber" />
        <StatCard label="My Submissions" value={lists.recentFieldReports.length} icon={CheckCircle2} tone="leaf" />
        <StatCard
          label="Offline Sync Queue"
          value={pendingSyncCount}
          helper={isOnline ? 'Ready to sync' : 'Offline — saved locally'}
          icon={WifiOff}
          tone={pendingSyncCount > 0 ? 'amber' : 'forest'}
        />
      </div>

      {/* Mobile-first Large Action Grid */}
      <Card
        title="Quick Field Actions"
        subtitle="Mobile-first workflows (Phase 3 & 4 will enable full offline submission & camera sync)"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Submit Work Update', icon: ClipboardCheck, tone: 'bg-forest text-white' },
            { label: 'Report Plant Loss', icon: Sprout, tone: 'bg-amber-600 text-white' },
            { label: 'Report Maintenance', icon: Wrench, tone: 'bg-sky-700 text-white' },
            { label: 'Report Site Issue & Photo', icon: Camera, tone: 'bg-red-700 text-white' },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <Link
                key={btn.label}
                to="/field-operations"
                className={`p-4 rounded-xl ${btn.tone} flex items-center gap-3 shadow-sm hover:opacity-95 transition-opacity`}
              >
                <Icon className="w-6 h-6 shrink-0" />
                <span className="text-sm font-semibold">{btn.label}</span>
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="My Assigned Sites" subtitle="Only sites mapped to your staff profile">
          <div className="space-y-3">
            {siteSummaries.map((site) => (
              <Link
                key={site.id}
                to={`/sites/${site.id}`}
                className="block p-4 rounded-xl border border-line hover:border-forest transition-colors"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-ink">{site.name}</p>
                  <Badge variant="forest">{site.city}</Badge>
                </div>
                <p className="text-xs text-ink-muted mt-1">{site.stage}</p>
                <div className="flex items-center gap-4 mt-2.5 text-xs text-ink-muted">
                  <span>{site.taskStats.pending} pending tasks</span>
                  <span>{site.recentFieldActivityCount} field logs</span>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card title="Recent Field Submissions" subtitle="Status and review feedback">
          <div className="space-y-2.5">
            {lists.recentFieldReports.map((r) => (
              <div key={r.id} className="p-3 rounded-lg border border-line flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{r.title}</p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {r.type.replace('_', ' ')} · {formatDateTime(r.observedAt)}
                  </p>
                </div>
                <Badge variant={getStatusVariant(r.status)}>{r.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
