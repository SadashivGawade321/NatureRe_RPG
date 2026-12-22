import express from 'express';
import { PERMISSIONS } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordActivity } from '../services/auditService.js';
import { getStore, persistStore } from '../services/dataStore.js';
import {
  detectSmartAlertsAndRecurringIssues,
  generateSiteSummaryDraft,
  runDataValidationScan,
} from '../services/aiService.js';

const router = express.Router();

router.get('/diagnostics', authenticate, (req, res) => {
  const aiModelConfigured = Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);
  const validationFindings = runDataValidationScan(req.user);
  const smartTracking = detectSmartAlertsAndRecurringIssues(req.user);

  res.json({
    aiModelConfigured,
    statusNote: aiModelConfigured
      ? 'External AI provider configured.'
      : 'No external LLM API key configured; running transparent local data-quality & trend rules.',
    validationFindings,
    smartTracking,
  });
});

router.post('/site-summary', authenticate, (req, res) => {
  const { siteId, dateFrom, dateTo } = req.body || {};
  if (!siteId) return res.status(400).json({ error: 'siteId is required.' });
  const draft = generateSiteSummaryDraft(req.user, { siteId, dateFrom, dateTo });
  return res.json({ draft });
});

router.post('/site-summary/approve', authenticate, requirePermission(PERMISSIONS.REVIEW_SUBMISSIONS), (req, res) => {
  const { siteId, summaryText, generationMode } = req.body || {};
  const store = getStore();
  store.approvedAiSummaries = store.approvedAiSummaries || [];
  const entry = {
    id: `aisum-${Date.now()}`,
    siteId,
    summaryText,
    generationMode,
    approvedBy: req.user.name,
    approvedAt: new Date().toISOString(),
  };
  store.approvedAiSummaries.unshift(entry);
  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'AiSummaryReport',
    recordId: entry.id,
    action: 'APPROVE_AI_ASSISTED_SUMMARY',
    newValue: { siteId, generationMode },
    siteId,
  });

  return res.status(201).json({ approvedSummary: entry });
});

export default router;
