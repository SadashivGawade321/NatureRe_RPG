import React, { useCallback, useEffect, useState } from 'react';
import {
  Wallet,
  Plus,
  Upload,
  Download,
  Edit3,
  AlertTriangle,
  Search,
  Calendar,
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
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import { formatINR } from '../../utils/formatters';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import SiteProjectExcelImportModal from '../../components/modals/SiteProjectExcelImportModal';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

const PERIOD_COLS = [
  { key: 'aprMay', label: 'Apr+May' },
  { key: 'jun', label: 'Jun' },
  { key: 'jul', label: 'Jul' },
  { key: 'aug', label: 'Aug' },
  { key: 'sep', label: 'Sep' },
  { key: 'oct', label: 'Oct' },
  { key: 'nov', label: 'Nov' },
  { key: 'dec', label: 'Dec' },
  { key: 'jan', label: 'Jan' },
  { key: 'feb', label: 'Feb' },
  { key: 'mar', label: 'Mar' },
];

const emptyPeriods = () =>
  PERIOD_COLS.reduce((acc, p) => {
    acc[p.key] = 0;
    return acc;
  }, {});

export default function BudgetManagementPage() {
  const { user } = useAuth();
  const isTeam = user?.role === ROLES.TEAM;

  const [lines, setLines] = useState([]);
  const [totals, setTotals] = useState({});
  const [sites, setSites] = useState([]);
  const [filterOptions, setFilterOptions] = useState({ financialYears: ['FY 26-27'], budgetHeads: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    financialYear: 'ALL',
    siteId: 'ALL',
    fundingRoute: 'ALL',
    budgetHead: 'ALL',
    search: '',
  });

  // Create / Edit Budget Line Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLine, setEditingLine] = useState(null);
  const [formState, setFormState] = useState({
    financialYear: 'FY 26-27',
    fundingRoute: 'Direct',
    siteId: '',
    budgetHead: 'Restoration',
    item: '',
    company: '',
    status: 'Planned',
    annualBudget: 0,
    woValuePrevFy: '',
    plan: emptyPeriods(),
    actual: emptyPeriods(),
  });
  const [saving, setSaving] = useState(false);

  // Excel Import Modal
  const [importOpen, setImportOpen] = useState(false);

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams(filters);
      const [bdgRes, siteRes] = await Promise.all([
        apiFetch(`/budgets?${params.toString()}`),
        apiFetch('/sites'),
      ]);
      setLines(bdgRes.lines || []);
      setTotals(bdgRes.totals || {});
      setFilterOptions(bdgRes.filterOptions || { financialYears: ['FY 26-27'], budgetHeads: [] });
      setSites(siteRes.sites || []);
    } catch (err) {
      setError(err.message || 'Unable to load budget records.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const directLines = lines.filter((l) => l.fundingRoute === 'Direct');
  const partnershipLines = lines.filter((l) => l.fundingRoute === 'Through Partnership');

  const monthlyTrendData = PERIOD_COLS.map((p) => ({
    period: p.label,
    planned: directLines.reduce((s, l) => s + Number(l.plan?.[p.key] || 0), 0),
    actual: directLines.reduce((s, l) => s + Number(l.actual?.[p.key] || 0), 0),
  }));

  const openCreate = () => {
    setEditingLine(null);
    setFormState({
      financialYear: 'FY 26-27',
      fundingRoute: 'Direct',
      siteId: sites[0]?.id || '',
      budgetHead: 'Restoration',
      item: '',
      company: '',
      status: 'Planned',
      annualBudget: 0,
      woValuePrevFy: '',
      plan: emptyPeriods(),
      actual: emptyPeriods(),
    });
    setModalOpen(true);
  };

  const openEdit = (line) => {
    setEditingLine(line);
    setFormState({
      financialYear: line.financialYear,
      fundingRoute: line.fundingRoute,
      siteId: line.siteId,
      budgetHead: line.budgetHead || '',
      item: line.item,
      company: line.company || '',
      status: line.status || '',
      annualBudget: line.annualBudget,
      woValuePrevFy: line.woValuePrevFy ?? '',
      plan: { ...emptyPeriods(), ...(line.plan || {}) },
      actual: { ...emptyPeriods(), ...(line.actual || {}) },
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingLine) {
        await apiFetch(`/budgets/${editingLine.id}`, {
          method: 'PATCH',
          body: JSON.stringify(formState),
        });
      } else {
        await apiFetch('/budgets', {
          method: 'POST',
          body: JSON.stringify(formState),
        });
      }
      setModalOpen(false);
      await loadBudgets();
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      'Financial Year',
      'Funding Route',
      'Project Site',
      'Budget Head',
      'Item',
      'Company',
      'Status',
      'Annual Budget',
      ...PERIOD_COLS.map((p) => `PLAN ${p.label}`),
      ...PERIOD_COLS.map((p) => `ACTUAL ${p.label}`),
      'On Calendar (AUTO)',
      'Not on Calendar (AUTO)',
      'Spent So Far (AUTO)',
      'Remaining Against Actual',
      'Utilisation %',
      'WO Value FY 25-26',
    ];
    const rows = lines.map((l) => [
      l.financialYear,
      l.fundingRoute,
      `"${(l.projectSiteLabel || '').replace(/"/g, '""')}"`,
      l.budgetHead,
      `"${l.item.replace(/"/g, '""')}"`,
      `"${(l.company || '').replace(/"/g, '""')}"`,
      l.status || '',
      l.metrics.annualBudget,
      ...PERIOD_COLS.map((p) => l.plan?.[p.key] ?? 0),
      ...PERIOD_COLS.map((p) => l.actual?.[p.key] ?? 0),
      l.metrics.onCalendar,
      l.metrics.notOnCalendar,
      l.metrics.spentSoFar,
      l.metrics.remainingAgainstActual,
      l.metrics.utilisationPct,
      l.woValuePrevFy ?? '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'naturere-urban-budget-fy26-27.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && lines.length === 0) {
    return <LoadingState label="Loading 33-column FY 2026–27 budget ledger..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">Budget Management (April–March)</h1>
          <p className="text-xs text-ink-muted mt-1">
            33-column workbook parity: combined Apr+May period, separated Direct vs Through
            Partnership routes, and grey auto-calculated totals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold hover:border-forest"
          >
            <Download className="w-3.5 h-3.5 text-forest" /> Export CSV
          </button>
          {isTeam && (
            <>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold hover:border-forest"
              >
                <Upload className="w-3.5 h-3.5 text-forest" /> Import Excel
              </button>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark"
              >
                <Plus className="w-3.5 h-3.5" /> Add Budget Line
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
      )}

      {/* 6 Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <StatCard label="Annual Budget" value={formatINR(totals.annualBudget)} icon={Wallet} />
        <StatCard label="Planned on Calendar" value={formatINR(totals.onCalendar)} icon={Calendar} />
        <StatCard label="Not on Calendar" value={formatINR(totals.notOnCalendar)} icon={Wallet} tone="amber" />
        <StatCard label="Spent So Far" value={formatINR(totals.spentSoFar)} icon={Wallet} tone="leaf" />
        <StatCard label="Remaining vs Actual" value={formatINR(totals.remainingAgainstActual)} icon={Wallet} />
        <StatCard label="Budget Utilisation" value={`${totals.utilisationPct || 0}%`} icon={Wallet} tone="leaf" />
      </div>

      {/* Filters */}
      <Card>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search item or company..."
              className="pl-8 pr-3 py-1.5 text-xs bg-canvas border border-line rounded-lg w-52"
            />
          </div>
          <select
            value={filters.financialYear}
            onChange={(e) => setFilters((f) => ({ ...f, financialYear: e.target.value }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
          >
            <option value="ALL">All Financial Years</option>
            {filterOptions.financialYears.map((fy) => (
              <option key={fy} value={fy}>
                {fy}
              </option>
            ))}
          </select>
          <select
            value={filters.siteId}
            onChange={(e) => setFilters((f) => ({ ...f, siteId: e.target.value }))}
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
            value={filters.fundingRoute}
            onChange={(e) => setFilters((f) => ({ ...f, fundingRoute: e.target.value }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
          >
            <option value="ALL">All Funding Routes</option>
            <option value="Direct">Direct</option>
            <option value="Through Partnership">Through Partnership</option>
          </select>
          <select
            value={filters.budgetHead}
            onChange={(e) => setFilters((f) => ({ ...f, budgetHead: e.target.value }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
          >
            <option value="ALL">All Budget Heads</option>
            {filterOptions.budgetHeads.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Monthly Trend Chart (Direct Lines) */}
      <Card
        title="Monthly Planned vs Actual Expenditure (Direct Execution)"
        subtitle="Apr+May remains a single combined opening period per workbook structure"
      >
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
              <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#6B756F' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6B756F' }} />
              <Tooltip formatter={(v) => formatINR(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="planned" name="PLAN" fill="#174D3A" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actual" name="ACTUAL" fill="#29965B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Direct Budget Lines (Full 33-Column Scrollable Grid) */}
      <Card
        title={`Direct Execution Budget Lines (${directLines.length})`}
        subtitle="Blue = PLAN | Orange = ACTUAL | Grey = AUTO-calculated fields"
        noPadding
      >
        {directLines.length === 0 ? (
          <EmptyState title="No Direct budget lines match filters" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] whitespace-nowrap">
              <thead className="border-b border-line">
                <tr>
                  <th className="px-3 py-2 bg-canvas">FY</th>
                  <th className="px-3 py-2 bg-canvas">Site</th>
                  <th className="px-3 py-2 bg-canvas">Head</th>
                  <th className="px-3 py-2 bg-canvas">Item</th>
                  <th className="px-3 py-2 bg-canvas">Company</th>
                  <th className="px-3 py-2 bg-canvas">Status</th>
                  <th className="px-3 py-2 bg-canvas text-right">Annual Budget</th>
                  {PERIOD_COLS.map((p) => (
                    <th key={`ph-${p.key}`} className="px-2.5 py-2 bg-sky-50 text-sky-900 text-right">
                      P:{p.label}
                    </th>
                  ))}
                  {PERIOD_COLS.map((p) => (
                    <th key={`ah-${p.key}`} className="px-2.5 py-2 bg-orange-50 text-orange-900 text-right">
                      A:{p.label}
                    </th>
                  ))}
                  <th className="px-3 py-2 bg-gray-100 text-right font-bold">On Calendar*</th>
                  <th className="px-3 py-2 bg-gray-100 text-right font-bold">Not on Cal.*</th>
                  <th className="px-3 py-2 bg-gray-100 text-right font-bold">Spent So Far*</th>
                  <th className="px-3 py-2 bg-gray-100 text-right font-bold">Remaining</th>
                  <th className="px-3 py-2 bg-canvas text-right">WO FY 25-26</th>
                  {isTeam && <th className="px-3 py-2 bg-canvas">Edit</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {directLines.map((l) => (
                  <tr key={l.id} className="hover:bg-canvas/50">
                    <td className="px-3 py-2">{l.financialYear}</td>
                    <td className="px-3 py-2">{l.projectSiteLabel}</td>
                    <td className="px-3 py-2">{l.budgetHead}</td>
                    <td className="px-3 py-2 font-semibold text-ink">
                      {l.item}
                      {l.metrics.isOverspent && (
                        <AlertTriangle className="inline w-3.5 h-3.5 text-red-600 ml-1" title="Overspent" />
                      )}
                    </td>
                    <td className="px-3 py-2 text-ink-muted">{l.company || '—'}</td>
                    <td className="px-3 py-2">{l.status || '—'}</td>
                    <td className="px-3 py-2 text-right font-semibold">{formatINR(l.metrics.annualBudget)}</td>
                    {PERIOD_COLS.map((p) => (
                      <td key={`p-${l.id}-${p.key}`} className="px-2.5 py-2 text-right bg-sky-50/30">
                        {Number(l.plan?.[p.key] || 0).toLocaleString('en-IN')}
                      </td>
                    ))}
                    {PERIOD_COLS.map((p) => (
                      <td key={`a-${l.id}-${p.key}`} className="px-2.5 py-2 text-right bg-orange-50/30">
                        {Number(l.actual?.[p.key] || 0).toLocaleString('en-IN')}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right bg-gray-100/70 font-semibold">
                      {formatINR(l.metrics.onCalendar)}
                    </td>
                    <td className="px-3 py-2 text-right bg-gray-100/70">
                      {formatINR(l.metrics.notOnCalendar)}
                    </td>
                    <td
                      className={`px-3 py-2 text-right bg-gray-100/70 font-bold ${
                        l.metrics.isOverspent ? 'text-red-700' : 'text-forest'
                      }`}
                    >
                      {formatINR(l.metrics.spentSoFar)}
                    </td>
                    <td className="px-3 py-2 text-right bg-gray-100/70">
                      {formatINR(l.metrics.remainingAgainstActual)}
                    </td>
                    <td className="px-3 py-2 text-right text-ink-muted">
                      {l.woValuePrevFy !== null ? formatINR(l.woValuePrevFy) : '—'}
                    </td>
                    {isTeam && (
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => openEdit(l)}
                          className="p-1 text-ink-muted hover:text-forest"
                          title="Edit budget line"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Through Partnership Section (Separated per workbook rules) */}
      <Card
        title={`Through Partnership Budget Lines (${partnershipLines.length})`}
        subtitle="Partner executes work; monthly calendar is not required and missing monthly actuals are not treated as zero spend"
        noPadding
      >
        {partnershipLines.length === 0 ? (
          <EmptyState title="No Through Partnership lines match filters" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-canvas border-b border-line text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3">FY</th>
                  <th className="px-4 py-3">Site</th>
                  <th className="px-4 py-3">Budget Head</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Partner / Company</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Annual Budget</th>
                  <th className="px-4 py-3 text-right">Not on Calendar (AUTO)</th>
                  {isTeam && <th className="px-4 py-3">Edit</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {partnershipLines.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3">{l.financialYear}</td>
                    <td className="px-4 py-3">{l.projectSiteLabel}</td>
                    <td className="px-4 py-3">{l.budgetHead}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{l.item}</td>
                    <td className="px-4 py-3">{l.company || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant="info">{l.status || 'Active'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-bold">{formatINR(l.metrics.annualBudget)}</td>
                    <td className="px-4 py-3 text-right text-ink-muted">
                      {formatINR(l.metrics.notOnCalendar)}
                    </td>
                    {isTeam && (
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => openEdit(l)}
                          className="p-1 text-ink-muted hover:text-forest"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create / Edit Budget Line Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLine ? 'Edit Budget Line' : 'Add Budget Line'}
        subtitle="Auto fields (On Calendar, Not on Calendar, Spent So Far) recalculate automatically"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Financial Year</label>
              <input
                type="text"
                required
                value={formState.financialYear}
                onChange={(e) => setFormState((f) => ({ ...f, financialYear: e.target.value }))}
                placeholder="FY 26-27"
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Funding Route</label>
              <select
                value={formState.fundingRoute}
                onChange={(e) => setFormState((f) => ({ ...f, fundingRoute: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              >
                <option value="Direct">Direct</option>
                <option value="Through Partnership">Through Partnership</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Project Site</label>
              <select
                value={formState.siteId}
                onChange={(e) => setFormState((f) => ({ ...f, siteId: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Budget Head</label>
              <input
                type="text"
                value={formState.budgetHead}
                onChange={(e) => setFormState((f) => ({ ...f, budgetHead: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Item *</label>
              <input
                type="text"
                required
                value={formState.item}
                onChange={(e) => setFormState((f) => ({ ...f, item: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Company / Vendor</label>
              <input
                type="text"
                value={formState.company}
                onChange={(e) => setFormState((f) => ({ ...f, company: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Status</label>
              <input
                type="text"
                value={formState.status}
                onChange={(e) => setFormState((f) => ({ ...f, status: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Annual Budget (INR) *</label>
              <input
                type="number"
                min="0"
                required
                value={formState.annualBudget}
                onChange={(e) => setFormState((f) => ({ ...f, annualBudget: Number(e.target.value) }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">WO Value FY 25-26 (ref)</label>
              <input
                type="number"
                min="0"
                value={formState.woValuePrevFy}
                onChange={(e) => setFormState((f) => ({ ...f, woValuePrevFy: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
          </div>

          {formState.fundingRoute === 'Direct' ? (
            <div className="space-y-3">
              <div>
                <p className="font-bold text-sky-900 mb-1.5">PLAN — Monthly Intended Expenditure (INR)</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {PERIOD_COLS.map((p) => (
                    <div key={`ep-${p.key}`}>
                      <label className="block text-[10px] text-ink-muted">{p.label}</label>
                      <input
                        type="number"
                        min="0"
                        value={formState.plan[p.key] ?? 0}
                        onChange={(e) =>
                          setFormState((f) => ({
                            ...f,
                            plan: { ...f.plan, [p.key]: Number(e.target.value || 0) },
                          }))
                        }
                        className="w-full px-2 py-1 bg-sky-50/40 border border-line rounded"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-bold text-orange-900 mb-1.5">ACTUAL — Monthly Real Expenditure (INR)</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {PERIOD_COLS.map((p) => (
                    <div key={`ea-${p.key}`}>
                      <label className="block text-[10px] text-ink-muted">{p.label}</label>
                      <input
                        type="number"
                        min="0"
                        value={formState.actual[p.key] ?? 0}
                        onChange={(e) =>
                          setFormState((f) => ({
                            ...f,
                            actual: { ...f.actual, [p.key]: Number(e.target.value || 0) },
                          }))
                        }
                        className="w-full px-2 py-1 bg-orange-50/40 border border-line rounded"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="p-3 rounded-lg bg-forest-light text-forest">
              Through Partnership route selected — monthly spending calendar is intentionally omitted.
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 border border-line rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-forest text-white rounded-lg font-semibold">
              {saving ? 'Saving...' : 'Save Budget Line'}
            </button>
          </div>
        </form>
      </Modal>

      <SiteProjectExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        defaultSiteId={filters.siteId !== 'ALL' ? filters.siteId : 'AUTO'}
        defaultDataType="budget"
        onImported={loadBudgets}
      />
    </div>
  );
}
