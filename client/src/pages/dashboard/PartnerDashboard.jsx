import React from 'react';
import { Link } from 'react-router-dom';
import { Trees, CheckCircle2, Camera, Wallet, ShieldCheck, ArrowRight } from 'lucide-react';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime, formatINR } from '../../utils/formatters';

export default function PartnerDashboard({ data }) {
  const { kpis, siteSummaries, lists } = data;

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-forest-light border border-forest/20 flex items-start gap-3 text-xs text-forest">
        <ShieldCheck className="w-4.5 h-4.5 shrink-0 mt-0.5" />
        <div>
          <strong>Partner Access Isolation Active:</strong> You can view only the green corridor
          sites assigned to your organisation. Attempts to open unassigned site URLs or API routes
          are blocked by the backend server (HTTP 403).
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Funded Sites" value={kpis.totalSites} icon={Trees} />
        <StatCard
          label="Tasks Completed"
          value={`${kpis.completedTasks} / ${kpis.totalTasks}`}
          icon={CheckCircle2}
          tone="leaf"
        />
        <StatCard label="Approved Photos" value={lists.visiblePhotosCount} icon={Camera} />
        <StatCard
          label="Permitted Site Budget"
          value={formatINR(kpis.annualBudget)}
          helper={`Spent so far: ${formatINR(kpis.actualSpending)}`}
          icon={Wallet}
        />
      </div>

      <Card title="Your Assigned Green Corridor Sites" subtitle="View-only funded site directory">
        {siteSummaries.length === 0 ? (
          <EmptyState
            title="No funded sites assigned"
            description="Contact the nature:re team if your organisation's site mapping needs updating."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {siteSummaries.map((site) => (
              <Link
                key={site.id}
                to={`/sites/${site.id}`}
                className="p-4 rounded-xl border border-line hover:border-forest transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Badge variant="forest">{site.city}</Badge>
                    <span className="text-xs font-mono text-ink-muted">{site.code}</span>
                  </div>
                  <h3 className="text-base font-bold text-ink mt-2">{site.name}</h3>
                  <p className="text-xs text-ink-muted mt-1">{site.description}</p>
                </div>
                <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                  <span className="font-medium text-forest">{site.stage}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    Open Site Dossier <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Card title="Approved Field Updates" subtitle="Only team-approved reports are visible to partners">
        {lists.recentFieldReports.length === 0 ? (
          <EmptyState
            title="No approved reports yet"
            description="Field updates appear here after review and approval by the nature:re team."
          />
        ) : (
          <div className="space-y-2.5">
            {lists.recentFieldReports.map((r) => (
              <div key={r.id} className="p-3 rounded-lg border border-line flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{r.title}</p>
                  <p className="text-xs text-ink-muted">
                    {r.description} · {formatDateTime(r.observedAt)}
                  </p>
                </div>
                <Badge variant="success">Approved</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
