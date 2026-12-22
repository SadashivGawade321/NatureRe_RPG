/**
 * SheetJS (xlsx) Workbook Importers & Flexible Column-Mapping Validators for Nature:re Urban.
 * Supports exact 16-column Project Tracking and 33-column Budget Tracking templates,
 * PLUS smart flexible column mapping for any existing project/site Excel file.
 */
import * as XLSX from 'xlsx';

const VALID_STATUSES = ['Not Started', 'In Progress', 'Completed', 'On Hold'];
const VALID_PRIORITIES = ['High', 'Medium', 'Low'];
const PERIOD_KEYS = ['aprMay', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec', 'jan', 'feb', 'mar'];

function normalizeHeader(h) {
  return String(h || '')
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

function parseExcelDate(val) {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === 'number') {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed) {
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${parsed.y}-${m}-${d}`;
    }
  }
  const str = String(val).trim();
  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) {
    return d.toISOString().slice(0, 10);
  }
  return 'INVALID_DATE';
}

function toOptionalNum(val) {
  if (val === null || val === undefined || val === '') return null;
  const cleaned = String(val).replace(/[₹,\s]/g, '').trim();
  if (cleaned === '') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 'INVALID_NUMBER';
}

function normalizeStatus(raw) {
  if (!raw) return 'Not Started';
  const v = String(raw).trim().toLowerCase();
  if (v === 'done' || v === 'complete' || v === 'completed' || v === 'closed') return 'Completed';
  if (v === 'in progress' || v === 'ongoing' || v === 'active' || v === 'wip') return 'In Progress';
  if (v === 'on hold' || v === 'hold' || v === 'paused' || v === 'blocked') return 'On Hold';
  if (v === 'not started' || v === 'pending' || v === 'todo' || v === 'open') return 'Not Started';
  return String(raw).trim();
}

function normalizePriority(raw) {
  if (!raw) return 'Medium';
  const v = String(raw).trim().toLowerCase();
  if (v === 'high' || v === 'urgent' || v === 'p1') return 'High';
  if (v === 'medium' || v === 'med' || v === 'normal' || v === 'p2') return 'Medium';
  if (v === 'low' || v === 'p3') return 'Low';
  return String(raw).trim();
}

export const PROJECT_FIELD_ALIASES = {
  taskName: ['task name', 'task title', 'title', 'activity', 'work item', 'name'],
  taskListName: ['task list name', 'task list', 'phase', 'stage', 'category', 'section'],
  milestone: ['milestone', 'deliverable', 'goal'],
  parentTaskName: ['parent task name', 'parent task', 'parent'],
  taskDescription: ['task', 'description', 'details', 'notes', 'remarks'],
  startDate: ['start date', 'start', 'begin date', 'from date'],
  dueDate: ['due date', 'deadline', 'end date', 'target date', 'finish date'],
  priority: ['priority', 'urgency'],
  status: ['status', 'state', 'progress status'],
  taskOwner: ['task owner', 'owner', 'assignee', 'assigned to', 'responsible'],
  reviewer: ['reviewer', 'approver', 'checked by'],
  workHours: ['work hours', 'hours', 'effort', 'man hours'],
  percentComplete: ['% complete', 'percent complete', 'completion', 'progress %', 'progress'],
  tags: ['tags', 'labels', 'keywords'],
  predecessor: ['predecessor', 'depends on', 'dependency'],
  project: ['project', 'project name', 'workstream'],
  siteName: ['site', 'site name', 'project site', 'location'],
};

export const BUDGET_FIELD_ALIASES = {
  item: ['item', 'particulars', 'line item', 'expense item', 'description', 'activity'],
  fundingRoute: ['funding route', 'route', 'funding mode', 'execution mode'],
  projectSiteLabel: ['project site', 'site', 'site name', 'location'],
  budgetHead: ['budget head', 'head', 'category', 'cost head'],
  company: ['company', 'vendor', 'partner', 'agency', 'contractor'],
  status: ['status', 'state'],
  annualBudget: ['annual budget fy 26 27', 'annual budget', 'budget', 'approved budget', 'total budget', 'amount'],
  woValuePrevFy: ['wo value fy 25 26 ref', 'wo value', 'previous wo', 'prev fy wo'],
};

function guessColumn(headers, aliases) {
  const normMap = new Map(headers.map((h) => [normalizeHeader(h), h]));
  for (const alias of aliases) {
    if (normMap.has(alias)) return normMap.get(alias);
  }
  for (const alias of aliases) {
    const match = headers.find((h) => normalizeHeader(h).includes(alias));
    if (match) return match;
  }
  return '';
}

/**
 * Inspects any uploaded Excel (.xlsx / .xls / .csv) file and extracts worksheets,
 * detected headers, ProjectSites mapping, and suggested Project vs Budget mappings.
 */
export async function inspectExcelWorkbook(file) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = wb.SheetNames || [];

  const projectSiteMap = {};
  if (sheetNames.includes('ProjectSites')) {
    const mapRows = XLSX.utils.sheet_to_json(wb.Sheets.ProjectSites, { defval: '' });
    mapRows.forEach((r) => {
      const proj = String(r.Project || '').trim();
      const site = String(r.Site || '').trim();
      if (proj && site) projectSiteMap[proj.toLowerCase()] = site;
    });
  }

  const dataSheets = {};
  sheetNames.forEach((name) => {
    if (name === 'ReadMe' || name === 'ProjectSites') return;
    const matrix = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' });
    if (!matrix.length) return;

    // Detect if Row 1 is a merged/banner row (e.g. Budget workbook has PLAN/ACTUAL on row 1, headers on row 2)
    let headerRowIdx = 0;
    const row0Joined = (matrix[0] || []).join(' ').toLowerCase();
    const row1Joined = (matrix[1] || []).join(' ').toLowerCase();
    if (
      (row0Joined.includes('plan') && row0Joined.includes('actual')) ||
      (row1Joined.includes('funding route') && row1Joined.includes('annual budget'))
    ) {
      headerRowIdx = 1;
    }

    const rawHeaders = (matrix[headerRowIdx] || []).map((h, i) => {
      const clean = String(h || '').trim();
      return clean || `Column_${i + 1}`;
    });

    // Disambiguate duplicate monthly headers like PLAN Apr+May vs ACTUAL Apr+May
    const seenHeaderCounts = new Map();
    const headers = rawHeaders.map((h, idx) => {
      const count = (seenHeaderCounts.get(h) || 0) + 1;
      seenHeaderCounts.set(h, count);
      if (headerRowIdx === 1 && idx >= 7 && idx <= 17) return `PLAN – ${h}`;
      if (headerRowIdx === 1 && idx >= 18 && idx <= 28) return `ACTUAL – ${h}`;
      return count > 1 ? `${h} (${count})` : h;
    });

    const rows = [];
    for (let r = headerRowIdx + 1; r < matrix.length; r += 1) {
      const rowArr = matrix[r] || [];
      const hasAnyValue = rowArr.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== '');
      if (!hasAnyValue) continue;
      const obj = { __excelRow: r + 1 };
      headers.forEach((h, idx) => {
        obj[h] = rowArr[idx] ?? '';
      });
      rows.push(obj);
    }

    const budgetHints = ['annual budget', 'funding route', 'budget head', 'spent so far', 'apr+may'];
    const isLikelyBudget =
      headers.some((h) => budgetHints.some((hint) => normalizeHeader(h).includes(hint))) ||
      name.toLowerCase().includes('budget');

    const projectMapping = {};
    Object.entries(PROJECT_FIELD_ALIASES).forEach(([field, aliases]) => {
      projectMapping[field] = guessColumn(headers, aliases);
    });

    const budgetMapping = {};
    Object.entries(BUDGET_FIELD_ALIASES).forEach(([field, aliases]) => {
      budgetMapping[field] = guessColumn(headers, aliases);
    });

    dataSheets[name] = {
      name,
      headers,
      rows,
      detectedType: isLikelyBudget ? 'budget' : 'project',
      projectMapping,
      budgetMapping,
    };
  });

  return {
    fileName: file.name,
    worksheetsDetected: sheetNames,
    dataSheetNames: Object.keys(dataSheets),
    dataSheets,
    projectSiteMap,
  };
}

/**
 * Validates and builds Project Task rows from ANY sheet using the active column mapping.
 */
export function buildProjectRowsFromSheet({
  sheet,
  mapping,
  projectSiteMap = {},
  existingTasks = [],
  duplicatePolicy = 'skip',
}) {
  const parsedRows = [];
  const errors = [];
  let totalRows = 0;
  let duplicateRows = 0;
  let missingValuesCount = 0;

  const existingKeys = new Set(
    existingTasks.map((t) => `${(t.project || '').toLowerCase()}::${t.taskName.toLowerCase()}`)
  );
  const fileSeenKeys = new Set();

  (sheet?.rows || []).forEach((row) => {
    const taskName = String(row[mapping.taskName] || '').trim();
    if (!taskName) return;

    totalRows += 1;
    const project = String((mapping.project ? row[mapping.project] : '') || sheet.name).trim();
    const mappedSite = mapping.siteName ? String(row[mapping.siteName] || '').trim() : '';
    const siteName = mappedSite || projectSiteMap[project.toLowerCase()] || sheet.name;

    const startDate = mapping.startDate ? parseExcelDate(row[mapping.startDate]) : null;
    const dueDate = mapping.dueDate ? parseExcelDate(row[mapping.dueDate]) : null;
    const workHours = mapping.workHours ? toOptionalNum(row[mapping.workHours]) : null;
    const percentComplete = mapping.percentComplete ? toOptionalNum(row[mapping.percentComplete]) : null;

    if (startDate === null) missingValuesCount += 1;
    if (dueDate === null) missingValuesCount += 1;
    if (workHours === null) missingValuesCount += 1;
    if (percentComplete === null) missingValuesCount += 1;

    const rowErrors = [];
    if (startDate === 'INVALID_DATE') rowErrors.push('Invalid Start Date');
    if (dueDate === 'INVALID_DATE') rowErrors.push('Invalid Due Date');
    if (workHours === 'INVALID_NUMBER') rowErrors.push('Work Hours must be numeric');
    if (percentComplete === 'INVALID_NUMBER') rowErrors.push('% Complete must be numeric');

    const status = mapping.status ? normalizeStatus(row[mapping.status]) : 'Not Started';
    if (!VALID_STATUSES.includes(status)) {
      rowErrors.push(`Invalid Status "${status}"`);
    }

    const priority = mapping.priority ? normalizePriority(row[mapping.priority]) : 'Medium';
    if (!VALID_PRIORITIES.includes(priority)) {
      rowErrors.push(`Invalid Priority "${priority}"`);
    }

    const dupKey = `${project.toLowerCase()}::${taskName.toLowerCase()}`;
    if (fileSeenKeys.has(dupKey)) {
      duplicateRows += 1;
      rowErrors.push('Duplicate Task Name inside uploaded sheet');
    } else {
      fileSeenKeys.add(dupKey);
    }

    const existsInDb = existingKeys.has(dupKey);
    if (existsInDb && duplicatePolicy === 'skip') {
      duplicateRows += 1;
    }

    if (rowErrors.length > 0) {
      errors.push({
        sheet: sheet.name,
        row: row.__excelRow,
        label: taskName,
        messages: rowErrors,
      });
      return;
    }

    const rawTags = mapping.tags ? String(row[mapping.tags] || '') : '';
    parsedRows.push({
      taskListName: mapping.taskListName ? String(row[mapping.taskListName] || 'General').trim() : 'General',
      milestone: mapping.milestone ? String(row[mapping.milestone] || '').trim() : '',
      taskName,
      parentTaskName: mapping.parentTaskName ? String(row[mapping.parentTaskName] || '').trim() : '',
      taskDescription: mapping.taskDescription ? String(row[mapping.taskDescription] || '').trim() : '',
      startDate,
      dueDate,
      priority,
      status,
      taskOwner: mapping.taskOwner ? String(row[mapping.taskOwner] || '').trim() : '',
      reviewer: mapping.reviewer ? String(row[mapping.reviewer] || '').trim() : '',
      workHours,
      percentComplete,
      tags: rawTags
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      predecessor: mapping.predecessor ? String(row[mapping.predecessor] || '').trim() : '',
      project,
      siteName,
      willUpdateExisting: existsInDb && duplicatePolicy === 'update',
    });
  });

  return {
    totalRows,
    validRows: parsedRows.length,
    invalidRows: errors.length,
    duplicateRows,
    missingValuesCount,
    errors,
    parsedRows,
  };
}

/**
 * Validates and builds Budget rows from ANY sheet using the active column mapping.
 */
export function buildBudgetRowsFromSheet({
  sheet,
  mapping,
  existingLines = [],
  duplicatePolicy = 'skip',
}) {
  const parsedRows = [];
  const errors = [];
  let totalRows = 0;
  let duplicateRows = 0;
  let missingValuesCount = 0;

  const existingKeys = new Set(
    existingLines.map((b) => `${(b.projectSiteLabel || '').toLowerCase()}::${b.item.toLowerCase()}`)
  );

  (sheet?.rows || []).forEach((row) => {
    const item = String(row[mapping.item] || '').trim();
    const fundingRouteRaw = mapping.fundingRoute ? String(row[mapping.fundingRoute] || 'Direct').trim() : 'Direct';
    const projectSiteLabel = mapping.projectSiteLabel ? String(row[mapping.projectSiteLabel] || '').trim() : '';

    if (!item) return;
    if (
      item.toUpperCase() === 'TOTAL' ||
      fundingRouteRaw.toUpperCase().includes('TOTAL') ||
      projectSiteLabel.toUpperCase().includes('TOTAL')
    ) {
      return;
    }

    totalRows += 1;
    const rowErrors = [];
    const fundingRoute = fundingRouteRaw.toLowerCase().includes('partner') ? 'Through Partnership' : 'Direct';

    const annualBudget = mapping.annualBudget ? toOptionalNum(row[mapping.annualBudget]) : 0;
    if (annualBudget === 'INVALID_NUMBER') {
      rowErrors.push('Annual budget must be numeric');
    }

    const plan = {};
    const actual = {};
    const PERIOD_LABELS = ['Apr+May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    PERIOD_KEYS.forEach((key, idx) => {
      const label = PERIOD_LABELS[idx];
      const pHeader = sheet.headers.find((h) => h === `PLAN – ${label}`) || '';
      const aHeader = sheet.headers.find((h) => h === `ACTUAL – ${label}`) || '';
      const pVal = pHeader ? toOptionalNum(row[pHeader]) : 0;
      const aVal = aHeader ? toOptionalNum(row[aHeader]) : 0;
      if (pVal === 'INVALID_NUMBER') rowErrors.push(`Invalid PLAN value for ${label}`);
      if (aVal === 'INVALID_NUMBER') rowErrors.push(`Invalid ACTUAL value for ${label}`);
      plan[key] = pVal === null || pVal === 'INVALID_NUMBER' ? 0 : pVal;
      actual[key] = aVal === null || aVal === 'INVALID_NUMBER' ? 0 : aVal;
    });

    const woVal = mapping.woValuePrevFy ? toOptionalNum(row[mapping.woValuePrevFy]) : null;
    if (woVal === 'INVALID_NUMBER') rowErrors.push('Invalid WO value FY 25-26');

    const company = mapping.company ? String(row[mapping.company] || '').trim() : '';
    const status = mapping.status ? String(row[mapping.status] || '').trim() : '';
    if (!company) missingValuesCount += 1;
    if (!status) missingValuesCount += 1;

    const dupKey = `${projectSiteLabel.toLowerCase()}::${item.toLowerCase()}`;
    const existsInDb = existingKeys.has(dupKey);
    if (existsInDb && duplicatePolicy === 'skip') duplicateRows += 1;

    if (rowErrors.length > 0) {
      errors.push({ sheet: sheet.name, row: row.__excelRow, label: item, messages: rowErrors });
      return;
    }

    const safeAnnual = annualBudget === null || annualBudget === 'INVALID_NUMBER' ? 0 : annualBudget;
    const onCalendar = PERIOD_KEYS.reduce((s, k) => s + plan[k], 0);
    const spentSoFar = PERIOD_KEYS.reduce((s, k) => s + actual[k], 0);

    parsedRows.push({
      fundingRoute,
      projectSiteLabel,
      budgetHead: mapping.budgetHead ? String(row[mapping.budgetHead] || 'Restoration').trim() : 'Restoration',
      item,
      company,
      status,
      annualBudget: safeAnnual,
      plan,
      actual,
      onCalendar,
      notOnCalendar: safeAnnual - onCalendar,
      spentSoFar,
      woValuePrevFy: woVal === 'INVALID_NUMBER' ? null : woVal,
    });
  });

  return {
    totalRows,
    validRows: parsedRows.length,
    invalidRows: errors.length,
    duplicateRows,
    missingValuesCount,
    errors,
    parsedRows,
  };
}

/**
 * Legacy helper wrappers kept for backwards compatibility.
 */
export async function parseProjectWorkbook(file, existingTasks = []) {
  const inspected = await inspectExcelWorkbook(file);
  const allRows = [];
  const allErrors = [];
  let totalRows = 0;
  let duplicateRows = 0;
  let missingValuesCount = 0;

  inspected.dataSheetNames.forEach((sName) => {
    const sheet = inspected.dataSheets[sName];
    const res = buildProjectRowsFromSheet({
      sheet,
      mapping: sheet.projectMapping,
      projectSiteMap: inspected.projectSiteMap,
      existingTasks,
    });
    totalRows += res.totalRows;
    duplicateRows += res.duplicateRows;
    missingValuesCount += res.missingValuesCount;
    allErrors.push(...res.errors);
    allRows.push(...res.parsedRows);
  });

  return {
    worksheetsDetected: inspected.worksheetsDetected,
    totalRows,
    validRows: allRows.length,
    invalidRows: allErrors.length,
    duplicateRows,
    missingValuesCount,
    errors: allErrors,
    parsedRows: allRows,
  };
}

export async function parseBudgetWorkbook(file, existingLines = []) {
  const inspected = await inspectExcelWorkbook(file);
  const targetName = inspected.dataSheetNames.includes('NatureRe Urban')
    ? 'NatureRe Urban'
    : inspected.dataSheetNames[0];
  if (!targetName) {
    return {
      worksheetsDetected: inspected.worksheetsDetected,
      totalRows: 0,
      validRows: 0,
      invalidRows: 1,
      duplicateRows: 0,
      missingValuesCount: 0,
      errors: [{ sheet: 'Workbook', row: 1, item: 'N/A', messages: ['No budget worksheet found.'] }],
      parsedRows: [],
    };
  }
  const sheet = inspected.dataSheets[targetName];
  const res = buildBudgetRowsFromSheet({
    sheet,
    mapping: sheet.budgetMapping,
    existingLines,
  });
  return {
    worksheetsDetected: inspected.worksheetsDetected,
    ...res,
  };
}
