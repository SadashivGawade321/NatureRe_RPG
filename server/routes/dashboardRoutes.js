import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { getFilteredDashboardData } from '../services/dashboardService.js';

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  const { city, siteId, projectId, financialYear, fundingRoute, dateFrom, dateTo } = req.query;
  const data = getFilteredDashboardData(req.user, {
    city,
    siteId,
    projectId,
    financialYear,
    fundingRoute,
    dateFrom,
    dateTo,
  });
  res.json(data);
});

export default router;
