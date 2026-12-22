import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Upload, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { apiFetch } from '../../services/api';
import {
  buildBudgetRowsFromSheet,
  buildProjectRowsFromSheet,
  inspectExcelWorkbook,
} from '../../utils/excelImport';
import Modal from '../common/Modal';
import Badge from '../common/Badge';

const PROJECT_MAPPING_FIELDS = [
  { key: 'taskName', label: 'Task Name *' },
  { key: 'taskListName', label: 'Task List / Phase' },
  { key: 'milestone', label: 'Milestone' },
  { key: 'parentTaskName', label: 'Parent Task Name' },
  { key: 'taskDescription', label: 'Description' },
  { key: 'startDate', label: 'Start Date' },
  { key: 'dueDate', label: 'Due Date' },
  { key: 'priority', label: 'Priority' },
  { key: 'status', label: 'Status' },
  { key: 'taskOwner', label: 'Task Owner' },
  { key: 'reviewer', label: 'Reviewer' },
  { key: 'workHours', label: 'Work Hours' },
  { key: 'percentComplete', label: '% Complete' },
  { key: 'tags', label: 'Tags' },
  { key: 'predecessor', label: 'Predecessor' },
  { key: 'project', label: 'Project' },
];

const BUDGET_MAPPING_FIELDS = [
  { key: 'item', label: 'Item / Particular *' },
  { key: 'fundingRoute', label: 'Funding Route' },
  { key: 'projectSiteLabel', label: 'Project Site' },
  { key: 'budgetHead', label: 'Budget Head' },
  { key: 'company', label: 'Company / Partner' },
  { key: 'status', label: 'Status' },
  { key: 'annualBudget', label: 'Annual Budget' },
  { key: 'woValuePrevFy', label: 'WO Value Prev FY' },
];

export default function SiteProjectExcelImportModal({
  open,
  onClose,
  defaultSiteId = 'AUTO',
  defaultProjectId = 'AUTO',
  defaultDataType = 'auto', // auto | project | budget
  onImported,
}) {
  const [sites, setSites] = useState([]);
  const [projects, setProjects] = useState([]);
  const [existingTasks, setExistingTasks] = useState([]);
  const [existingBudgets, setExistingBudgets] = useState([]);

  const [targetSiteId, setTargetSiteId] = useState(defaultSiteId);
  const [targetProjectId, setTargetProjectId] = useState(defaultProjectId);
  const [dataTypeOverride, setDataTypeOverride] = useState(defaultDataType);
  const [duplicatePolicy, setDuplicatePolicy] = useState('skip');
  const [financialYear, setFinancialYear] = useState('FY 26-27');

  const [inspected, setInspected] = useState(null);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [columnMapping, setColumnMapping] = useState({});
  const [importing, setImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setTargetSiteId(defaultSiteId);
    setTargetProjectId(defaultProjectId);
    setDataTypeOverride(defaultDataType);
    setInspected(null);
    setSelectedSheet('');
    setColumnMapping({});
    setResultMsg('');
    setErrorMsg('');

    Promise.all([
      apiFetch('/sites'),
      apiFetch('/pm/projects'),
      apiFetch('/pm/tasks'),
      apiFetch('/budgets'),
    ])
      .then(([sRes, pRes, tRes, bRes]) => {
        setSites(sRes.sites || []);
        setProjects(pRes.projects || []);
        setExistingTasks(tRes.tasks || []);
        setExistingBudgets(bRes.lines || []);
      })
      .catch(() => null);
  }, [open, defaultSiteId, defaultProjectId, defaultDataType]);

  const activeSheet = inspected?.dataSheets?.[selectedSheet] || null;

  const effectiveType = useMemo(() => {
    if (dataTypeOverride !== 'auto') return dataTypeOverride;
    return activeSheet?.detectedType || 'project';
  }, [dataTypeOverride, activeSheet]);

  useEffect(() => {
    if (!activeSheet) return;
    setColumnMapping(
      effectiveType === 'budget' ? { ...activeSheet.budgetMapping } : { ...activeSheet.projectMapping }
    );
  }, [activeSheet, effectiveType]);

  const preview = useMemo(() => {
    if (!activeSheet) return null;
    if (effectiveType === 'budget') {
      return buildBudgetRowsFromSheet({
        sheet: activeSheet,
        mapping: columnMapping,
        existingLines: existingBudgets,
        duplicatePolicy,
      });
    }
    return buildProjectRowsFromSheet({
      sheet: activeSheet,
      mapping: columnMapping,
      projectSiteMap: inspected?.projectSiteMap || {},
      existingTasks,
      duplicatePolicy,
    });
  }, [activeSheet, effectiveType, columnMapping, inspected, existingTasks, existingBudgets, duplicatePolicy]);

  const filteredProjects =
    targetSiteId === 'AUTO'
      ? projects
      : projects.filter((p) => p.siteId === targetSiteId);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setResultMsg('');
    try {
      const res = await inspectExcelWorkbook(file);
      if (!res.dataSheetNames.length) {
        setErrorMsg('No data worksheets found in this file (only ReadMe/empty sheets detected).');
        return;
      }
      setInspected(res);
      const firstSheet = res.dataSheetNames[0];
      setSelectedSheet(firstSheet);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to parse Excel file.');
    }
  };

  const handleCommit = async () => {
    if (!preview || preview.parsedRows.length === 0) return;
    setImporting(true);
    setErrorMsg('');
    try {
      if (effectiveType === 'budget') {
        const res = await apiFetch('/budgets/import', {
          method: 'POST',
          body: JSON.stringify({
            rows: preview.parsedRows,
            financialYear,
            targetSiteId,
            duplicatePolicy,
          }),
        });
        setResultMsg(
          `Success: ${res.importedCount} budget line(s) added, ${res.updatedCount} updated, ${res.skippedDuplicates} skipped.`
        );
      } else {
        const res = await apiFetch('/pm/tasks/import', {
          method: 'POST',
          body: JSON.stringify({
            rows: preview.parsedRows,
            targetSiteId,
            targetProjectId,
            duplicatePolicy,
          }),
        });
        setResultMsg(
          `Success: ${res.importedCount} task(s) added, ${res.updatedCount} updated, ${res.skippedDuplicates} skipped.`
        );
      }
      if (onImported) await onImported();
    } catch (err) {
      setErrorMsg(err.message || 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const fieldsList = effectiveType === 'budget' ? BUDGET_MAPPING_FIELDS : PROJECT_MAPPING_FIELDS;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Upload Existing Excel File to Site / Project"
      subtitle="Fetch rows from any .xlsx, .xls, or .csv workbook and merge directly into existing site/project data"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {resultMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>{resultMsg}</span>
          </div>
        )}

        {/* Step 1: Target Site, Project & Merge Policy */}
        <div className="p-3.5 rounded-xl bg-canvas border border-line space-y-3">
          <p className="font-bold text-ink">1. Select Target Site, Project &amp; Merge Behaviour</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-ink-muted">Import Type</label>
              <select
                value={dataTypeOverride}
                onChange={(e) => setDataTypeOverride(e.target.value)}
                className="w-full px-2.5 py-2 bg-surface border border-line rounded-lg"
              >
                <option value="auto">Auto-detect from file</option>
                <option value="project">Project Tasks</option>
                <option value="budget">Budget Lines</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-ink-muted">Target Site</label>
              <select
                value={targetSiteId}
                onChange={(e) => {
                  setTargetSiteId(e.target.value);
                  setTargetProjectId('AUTO');
                }}
                className="w-full px-2.5 py-2 bg-surface border border-line rounded-lg"
              >
                <option value="AUTO">Auto-detect from Excel</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </div>

            {effectiveType === 'project' ? (
              <div>
                <label className="block font-semibold mb-1 text-ink-muted">Target Project</label>
                <select
                  value={targetProjectId}
                  onChange={(e) => setTargetProjectId(e.target.value)}
                  className="w-full px-2.5 py-2 bg-surface border border-line rounded-lg"
                >
                  <option value="AUTO">Auto-detect / Create from file</option>
                  {filteredProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block font-semibold mb-1 text-ink-muted">Financial Year</label>
                <input
                  type="text"
                  value={financialYear}
                  onChange={(e) => setFinancialYear(e.target.value)}
                  className="w-full px-2.5 py-2 bg-surface border border-line rounded-lg"
                />
              </div>
            )}

            <div>
              <label className="block font-semibold mb-1 text-ink-muted">Existing Records</label>
              <select
                value={duplicatePolicy}
                onChange={(e) => setDuplicatePolicy(e.target.value)}
                className="w-full px-2.5 py-2 bg-surface border border-line rounded-lg"
              >
                <option value="skip">Append new only (skip matches)</option>
                <option value="update">Append new + update matches</option>
              </select>
            </div>
          </div>
        </div>

        {/* Step 2: File Upload & Worksheet Selection */}
        <div className="p-3.5 rounded-xl bg-canvas border border-line space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-ink flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-forest" /> 2. Choose Excel / CSV File
            </p>
            {inspected && (
              <Badge variant="forest">
                <FileSpreadsheet className="w-3 h-3" /> {inspected.fileName}
              </Badge>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="flex-1 text-xs text-ink-muted file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-forest text-white file:text-white file:bg-forest hover:file:bg-forest-dark cursor-pointer"
            />
            {inspected?.dataSheetNames?.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-ink-muted">Sheet:</span>
                <select
                  value={selectedSheet}
                  onChange={(e) => setSelectedSheet(e.target.value)}
                  className="px-2.5 py-1.5 bg-surface border border-line rounded-lg font-semibold"
                >
                  {inspected.dataSheetNames.map((name) => (
                    <option key={name} value={name}>
                      {name} ({inspected.dataSheets[name].rows.length} rows)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Flexible Column Mapping */}
        {activeSheet && (
          <div className="p-3.5 rounded-xl bg-surface border border-line space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-bold text-ink">
                3. Column Mapping ({effectiveType === 'budget' ? 'Budget Lines' : 'Project Tasks'})
              </p>
              <span className="text-[11px] text-ink-muted">
                Auto-matched {Object.values(columnMapping).filter(Boolean).length} column(s) — adjust if your file uses custom headers
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-44 overflow-y-auto pr-1">
              {fieldsList.map((f) => (
                <div key={f.key}>
                  <label className="block text-[11px] font-semibold text-ink-muted mb-0.5 truncate">
                    {f.label}
                  </label>
                  <select
                    value={columnMapping[f.key] || ''}
                    onChange={(e) =>
                      setColumnMapping((prev) => ({ ...prev, [f.key]: e.target.value }))
                    }
                    className="w-full px-2 py-1.5 bg-canvas border border-line rounded text-[11px]"
                  >
                    <option value="">— Not in file —</option>
                    {activeSheet.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Validation & Merge Preview */}
        {preview && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2.5 rounded-lg bg-canvas border border-line">
                <p className="text-ink-muted">Detected Rows</p>
                <p className="font-bold text-ink">{preview.totalRows}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-canvas border border-line">
                <p className="text-ink-muted">Ready to Import</p>
                <p className="font-bold text-forest">{preview.validRows}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-canvas border border-line">
                <p className="text-ink-muted">Invalid Rows</p>
                <p className="font-bold text-red-700">{preview.invalidRows}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-canvas border border-line">
                <p className="text-ink-muted">Existing Matches</p>
                <p className="font-bold text-amber-700">{preview.duplicateRows}</p>
              </div>
            </div>

            {preview.errors.length > 0 && (
              <div className="max-h-28 overflow-y-auto p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-1">
                <p className="font-bold text-amber-900">Validation Issues (not silently discarded):</p>
                {preview.errors.map((err, idx) => (
                  <p key={idx} className="text-amber-900">
                    [Row {err.row}] {err.label}: {err.messages.join(', ')}
                  </p>
                ))}
              </div>
            )}

            {preview.parsedRows.length > 0 && (
              <div className="border border-line rounded-lg overflow-x-auto max-h-40">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-canvas border-b border-line text-ink-muted">
                    <tr>
                      {effectiveType === 'budget' ? (
                        <>
                          <th className="px-2.5 py-1.5">Route</th>
                          <th className="px-2.5 py-1.5">Head</th>
                          <th className="px-2.5 py-1.5">Item</th>
                          <th className="px-2.5 py-1.5 text-right">Annual</th>
                        </>
                      ) : (
                        <>
                          <th className="px-2.5 py-1.5">Task Name</th>
                          <th className="px-2.5 py-1.5">Milestone</th>
                          <th className="px-2.5 py-1.5">Status</th>
                          <th className="px-2.5 py-1.5">Priority</th>
                          <th className="px-2.5 py-1.5">Due Date</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {preview.parsedRows.slice(0, 6).map((row, i) => (
                      <tr key={i}>
                        {effectiveType === 'budget' ? (
                          <>
                            <td className="px-2.5 py-1.5">{row.fundingRoute}</td>
                            <td className="px-2.5 py-1.5">{row.budgetHead}</td>
                            <td className="px-2.5 py-1.5 font-semibold">{row.item}</td>
                            <td className="px-2.5 py-1.5 text-right">
                              ₹{Number(row.annualBudget || 0).toLocaleString('en-IN')}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-2.5 py-1.5 font-semibold">{row.taskName}</td>
                            <td className="px-2.5 py-1.5">{row.milestone || '—'}</td>
                            <td className="px-2.5 py-1.5">{row.status}</td>
                            <td className="px-2.5 py-1.5">{row.priority}</td>
                            <td className="px-2.5 py-1.5">{row.dueDate || 'Blank'}</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-line rounded-lg font-semibold hover:bg-canvas"
          >
            Close
          </button>
          <button
            type="button"
            disabled={importing || !preview || preview.validRows === 0}
            onClick={handleCommit}
            className="px-4 py-2 rounded-lg bg-forest text-white font-semibold hover:bg-forest-dark disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <span>
              {importing
                ? 'Importing...'
                : `Import ${preview?.validRows || 0} Row(s) & Merge`}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
