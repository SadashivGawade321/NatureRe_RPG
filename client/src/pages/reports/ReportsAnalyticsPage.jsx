import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Printer,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

const REPORT_TYPES = [
  { id: 'site-summary', label: '1. Site Summary Report' },
  { id: 'project-progress', label: '2. Project Progress Report' },
  { id: 'task', label: '3. Task Report' },
  { id: 'overdue-task', label: '4. Overdue Task Report' },
  { id: 'milestone', label: '5. Milestone Report' },
  { id: 'field-activity', label: '6. Field Activity Report' },
  { id: 'plant-loss', label: '7. Plant Loss Report' },
  { id: 'maintenance', label: '8. Maintenance Report' },
  { id: 'site-issue', label: '9. Site Issue Report' },
  { id: 'monthly-budget', label: '10. Monthly Budget Report' },
  { id: 'fy-budget', label: '11. Financial Year Budget Report' },
  { id: 'partner', label: '12. Partner Report' },
];

export default function ReportsAnalyticsPage() {
  const { user } = useAuth();
  const isTeam = user?.role === ROLES.TEAM;

  const [selectedReport, setSelectedReport] = useState('site-summary');
  const [sites, setSites] = useState([]);
  const [filters, setFilters] = useState({
    city: 'ALL',
    siteId: 'ALL',
    financialYear: 'ALL',
    fundingRoute: 'ALL',
    dateFrom: '',
    dateTo: '',
  });
  const [reportData, setReportData] = useState({ columns: [], rows: [] });
  const [loading, setLoading] = useState(true);

  // Phase 9 AI-Assisted Diagnostics & Draft Summary State
  const [aiDiag, setAiDiag] = useState(null);
  const [aiSiteId, setAiSiteId] = useState('');
  const [aiDraft, setAiDraft] = useState(null);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiApprovedMsg, setAiApprovedMsg] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(filters);
      const res = await apiFetch(`/reports/${selectedReport}?${params.toString()}`);
      setReportData(res);
    } finally {
      setLoading(false);
    }
  }, [selectedReport, filters]);

  useEffect(() => {
    apiFetch('/sites').then((res) => {
      const s = res.sites || [];
      setSites(s);
      if (s.length && !aiSiteId) setAiSiteId(s[0].id);
    });
    apiFetch('/ai/diagnostics').then(setAiDiag).catch(() => null);
  }, [aiSiteId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const exportCsv = () => {
    const cols = reportData.columns || [];
    const rows = reportData.rows || [];
    const escape = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      return str.includes(',') || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    };
    const csv = [cols.map(escape).join(','), ...rows.map((r) => cols.map((c) => escape(r[c])).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `naturere-urban-${selectedReport}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateDraft = async () => {
    if (!aiSiteId) return;
    setAiGenerating(true);
    setAiApprovedMsg('');
    try {
      const res = await apiFetch('/ai/site-summary', {
        method: 'POST',
        body: JSON.stringify({
          siteId: aiSiteId,
          dateFrom: filters.dateFrom,
          dateTo: filters.dateTo,
        }),
      });
      setAiDraft(res.draft);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleApproveDraft = async () => {
    if (!aiDraft) return;
    await apiFetch('/ai/site-summary/approve', {
      method: 'POST',
      body: JSON.stringify({
        siteId: aiDraft.site.id,
        summaryText: JSON.stringify(aiDraft.sections),
        generationMode: aiDraft.generationMode,
      }),
    });
    setAiApprovedMsg('Summary reviewed and logged as an approved site summary record.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-ink">Reports, Analytics &amp; AI Insights</h1>
          <p className="text-xs text-ink-muted mt-1">
            All 12 permission-filtered operational/financial reports, CSV exports, and reviewed
            AI-assisted diagnostics.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold hover:border-forest"
          >
            <Printer className="w-3.5 h-3.5 text-forest" /> Print View
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!reportData.rows?.length}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> Export Filtered CSV
          </button>
        </div>
      </div>

      {/* Report Selector & Filters */}
      <Card className="print:hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 mb-4">
          {REPORT_TYPES.map((rep) => (
            <button
              key={rep.id}
              type="button"
              onClick={() => setSelectedReport(rep.id)}
              className={`text-left px-3 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-2 ${
                selectedReport === rep.id
                  ? 'bg-forest text-white border-forest'
                  : 'bg-canvas text-ink border-line hover:border-forest'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{rep.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
          <select
            value={filters.city}
            onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value, siteId: 'ALL' }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
          >
            <option value="ALL">All Cities</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Pune">Pune</option>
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
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
            aria-label="Date From"
          />
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
            aria-label="Date To"
          />
        </div>
      </Card>

      {/* Active Report Output Table */}
      <Card
        title={REPORT_TYPES.find((r) => r.id === selectedReport)?.label}
        subtitle={`Showing ${reportData.rows?.length || 0} permitted record(s)`}
        noPadding
      >
        {loading ? (
          <LoadingState label="Generating filtered report..." />
        ) : !reportData.rows?.length ? (
          <EmptyState title="No records match the current report filters" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-canvas border-b border-line text-ink-muted uppercase">
                <tr>
                  {reportData.columns.map((col) => (
                    <th key={col} className="px-4 py-3 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reportData.rows.map((row, i) => (
                  <tr key={i} className="hover:bg-canvas/50">
                    {reportData.columns.map((col) => (
                      <td key={col} className="px-4 py-2.5 whitespace-nowrap">
                        {row[col] === '' || row[col] === null || row[col] === undefined ? '—' : String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Phase 9: AI-Assisted Validation, Smart Tracking & Site Summary Drafts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:hidden">
        <Card
          title="Automated Data Validation &amp; Expense Trend Alerts"
          subtitle={aiDiag?.statusNote || 'Inspecting stored records for gaps and anomalies'}
          action={
            <Badge variant={aiDiag?.aiModelConfigured ? 'forest' : 'warning'}>
              {aiDiag?.aiModelConfigured ? 'LLM Connected' : 'Local Rule Diagnostics'}
            </Badge>
          }
        >
          {!aiDiag ? (
            <LoadingState label="Running data-quality diagnostics..." />
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {aiDiag.validationFindings.map((f) => (
                <div key={f.id} className="p-3 rounded-lg border border-line bg-canvas/50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                      <AlertTriangle
                        className={`w-3.5 h-3.5 ${
                          f.severity === 'High' ? 'text-red-600' : 'text-amber-600'
                        }`}
                      />
                      {f.title}
                    </span>
                    <Badge variant={f.severity === 'High' ? 'error' : 'warning'}>{f.severity}</Badge>
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1">{f.explanation}</p>
                </div>
              ))}
              {aiDiag.smartTracking.recurringIssues.map((rec, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-amber-200 bg-amber-50/50">
                  <p className="text-xs font-bold text-amber-900">
                    Recurring Pattern: {rec.siteName} — {rec.category} ({rec.count} reports)
                  </p>
                  <p className="text-[11px] text-amber-800 mt-0.5">{rec.records.join(' · ')}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title="AI-Assisted Site Summary Draft Generator"
          subtitle="Requires human review before becoming an official report"
        >
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={aiSiteId}
                onChange={(e) => setAiSiteId(e.target.value)}
                className="flex-1 px-3 py-2 bg-canvas border border-line rounded-lg"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={aiGenerating}
                onClick={handleGenerateDraft}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white font-semibold hover:bg-forest-dark"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiGenerating ? 'Compiling...' : 'Generate Draft Summary'}
              </button>
            </div>

            {aiDraft && (
              <div className="p-4 rounded-xl border border-line bg-canvas/50 space-y-3">
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiDraft.disclaimer}</span>
                </div>
                <div className="space-y-1.5">
                  <p>
                    <strong>Site:</strong> {aiDraft.site.name} ({aiDraft.site.stage})
                  </p>
                  <p>
                    <strong>Project Progress:</strong> {aiDraft.sections.projectProgress}
                  </p>
                  <p>
                    <strong>Field Activities:</strong> {aiDraft.sections.fieldActivities}
                  </p>
                  <p>
                    <strong>Budget Snapshot:</strong> {aiDraft.sections.budgetSnapshot}
                  </p>
                </div>
                {aiApprovedMsg && (
                  <p className="text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> {aiApprovedMsg}
                  </p>
                )}
                {isTeam && (
                  <button
                    type="button"
                    onClick={handleApproveDraft}
                    className="px-3.5 py-2 rounded-lg bg-forest text-white font-semibold"
                  >
                    Mark Reviewed &amp; Approve Summary
                  </button>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
