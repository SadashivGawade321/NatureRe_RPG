import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trees,
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ClipboardCheck,
  Wallet,
  TrendingUp,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatINR, getStatusVariant } from '../../utils/formatters';

export default function TopManagementDashboard({ data }) {
  const navigate = useNavigate();
  const { kpis, siteSummaries, charts, lists, roleContext } = data;

  return (
    <div className="space-y-6">
      {/* Methodology confirmation banner */}
      {!roleContext?.progressMethodology?.confirmedByOrg && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" />
          <div>
            <strong>Provisional Progress Method ({roleContext?.progressMethodology?.method}):</strong>{' '}
            Source Excel rows leave <code>% Complete</code> mostly blank. Values marked &ldquo;Pending
            % data&rdquo; are not fabricated; confirm official methodology in Settings once approved.
          </div>
        </div>
      )}

      {/* 10 Executive KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Total Sites" value={kpis.totalSites} icon={Trees} onClick={() => navigate('/sites')} />
        <StatCard label="Active Projects" value={kpis.activeProjects} icon={FolderKanban} onClick={() => navigate('/projects')} />
        <StatCard label="Total Tasks" value={kpis.totalTasks} icon={ClipboardCheck} />
        <StatCard label="Completed Tasks" value={kpis.completedTasks} icon={CheckCircle2} tone="leaf" />
        <StatCard label="Pending Tasks" value={kpis.pendingTasks} icon={Clock} tone="amber" />
        <StatCard label="Overdue Tasks" value={kpis.overdueTasks} icon={AlertTriangle} tone="red" />
        <StatCard label="Awaiting Review" value={kpis.awaitingReview} icon={ClipboardCheck} tone="amber" />
        <StatCard label="Annual Budget (FY 26-27)" value={formatINR(kpis.annualBudget)} icon={Wallet} onClick={() => navigate('/budgets')} />
        <StatCard label="Actual Spending" value={formatINR(kpis.actualSpending)} icon={TrendingUp} tone="leaf" />
        <StatCard
          label="Budget Utilisation"
          value={`${kpis.budgetUtilisationPct}%`}
          helper={`On Calendar: ${formatINR(kpis.onCalendarTotal)}`}
          icon={TrendingUp}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Monthly Planned vs Actual Spending (Direct)"
          subtitle="Preserves combined Apr+May period from FY 2026–27 workbook"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlySpendChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#6B756F' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B756F' }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="planned" name="Plan" fill="#174D3A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual" fill="#29965B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Task Distribution by Status" subtitle="Across filtered sites and projects">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.taskStatusDistribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#6B756F' }} />
                <YAxis dataKey="status" type="category" width={95} tick={{ fontSize: 12, fill: '#202B27' }} />
                <Tooltip />
                <Bar dataKey="count" name="Tasks" fill="#29965B" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Site-Wise Task Progress &amp; Completion" subtitle="Completed vs Pending tasks across the six corridor sites">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={siteSummaries.map((s) => ({
                  site: s.code,
                  completed: s.taskStats.completed,
                  pending: s.taskStats.pending,
                  overdue: s.taskStats.overdue,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                <XAxis dataKey="site" tick={{ fontSize: 11, fill: '#6B756F' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B756F' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="completed" name="Completed" fill="#29965B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#D97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="overdue" name="Overdue" fill="#DC2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Funding Route &amp; Budget Utilisation" subtitle="Direct vs Through Partnership allocation vs spent">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.fundingRouteDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                <XAxis dataKey="route" tick={{ fontSize: 11, fill: '#6B756F' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B756F' }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="annualBudget" name="Annual Budget" fill="#174D3A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="spentSoFar" name="Spent So Far" fill="#29965B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Site Budget Utilisation (%)" subtitle="Spent So Far as percentage of Annual Budget per site">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={siteSummaries.map((s) => ({
                  site: s.code,
                  utilisation: s.budgetSummary?.utilisationPct || 0,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                <XAxis dataKey="site" tick={{ fontSize: 11, fill: '#6B756F' }} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#6B756F' }} />
                <Tooltip formatter={(val) => `${val}%`} />
                <Bar dataKey="utilisation" name="Utilisation %" fill="#174D3A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Site Performance Comparison" subtitle="Task completion count vs open site issues">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={siteSummaries.map((s) => ({
                  site: s.code,
                  completed: s.taskStats.completed,
                  fieldLogs: s.recentFieldActivityCount,
                  issues: s.openIssuesCount,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                <XAxis dataKey="site" tick={{ fontSize: 11, fill: '#6B756F' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B756F' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="completed" name="Completed Tasks" fill="#174D3A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fieldLogs" name="Field Reports" fill="#29965B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="issues" name="Open Issues" fill="#DC2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Site Performance Summary Table */}
      <Card
        title="Six-Site Performance Summary"
        subtitle="Click any site to open its full 10-tab operational dossier"
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas border-b border-line text-xs text-ink-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Site</th>
                <th className="px-4 py-3 font-semibold">City</th>
                <th className="px-4 py-3 font-semibold">Stage</th>
                <th className="px-4 py-3 font-semibold">Tasks (Done / Total)</th>
                <th className="px-4 py-3 font-semibold">Overdue</th>
                <th className="px-4 py-3 font-semibold">Progress</th>
                <th className="px-4 py-3 font-semibold">Spent / Annual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {siteSummaries.map((site) => (
                <tr key={site.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3 font-semibold text-forest">
                    <Link to={`/sites/${site.id}`} className="hover:underline">
                      {site.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{site.city}</td>
                  <td className="px-4 py-3">
                    <Badge variant="forest">{site.stage}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {site.taskStats.completed} / {site.taskStats.total}
                  </td>
                  <td className="px-4 py-3">
                    {site.taskStats.overdue > 0 ? (
                      <Badge variant="error">{site.taskStats.overdue} overdue</Badge>
                    ) : (
                      <Badge variant="success">0</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {site.progress.percent !== null ? (
                      <span className="font-medium">{site.progress.percent}%</span>
                    ) : (
                      <span className="text-xs text-ink-muted">Pending % data</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold text-ink">
                      {formatINR(site.budgetSummary?.spentSoFar)}
                    </span>{' '}
                    / {formatINR(site.budgetSummary?.annualBudget)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Alerts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Overdue Tasks" subtitle="Due date passed and status is not Completed">
          {lists.overdueTaskList.length === 0 ? (
            <EmptyState title="No overdue tasks" description="All scheduled tasks are within deadlines." />
          ) : (
            <div className="space-y-2.5">
              {lists.overdueTaskList.map((t) => (
                <div key={t.id} className="p-3 rounded-lg border border-red-200 bg-red-50/40 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">{t.taskName}</p>
                    <p className="text-xs text-ink-muted">
                      {t.project} · Owner: {t.taskOwner}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge variant="error">Due {formatDate(t.dueDate)}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Financial & Field Alerts" subtitle="Overspent budget lines and recent plant losses">
          <div className="space-y-3">
            {lists.financialAlerts.map((alert) => (
              <div key={alert.id} className="p-3 rounded-lg border border-amber-200 bg-amber-50/50">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">{alert.item}</p>
                  <Badge variant="error">+{formatINR(alert.variance)} over</Badge>
                </div>
                <p className="text-xs text-ink-muted mt-1">
                  {alert.siteName}: Spent {formatINR(alert.spentSoFar)} vs Annual {formatINR(alert.annualBudget)}
                </p>
              </div>
            ))}
            {lists.plantLossAlerts.map((r) => (
              <div key={r.id} className="p-3 rounded-lg border border-line bg-canvas/60 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-ink">{r.title}</p>
                  <p className="text-xs text-ink-muted">
                    {r.quantity} affected · {r.category}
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
