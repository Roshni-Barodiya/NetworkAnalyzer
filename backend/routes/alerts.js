/**
 * GET /api/alerts         - Active alerts, filterable by severity/type
 * PATCH /api/alerts/:id   - Resolve an alert
 */

const express = require('express');
const router = express.Router();
const { Alert } = require('../models');
const logger = require('../utils/logger');

// GET /api/alerts
router.get('/', async (req, res) => {
  try {
    const { severity, type, resolved = 'false', limit = 50 } = req.query;
    const filter = { resolved: resolved === 'true' };
    if (severity) filter.severity = severity;
    if (type) filter.type = type;

    const alerts = await Alert.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({ count: alerts.length, data: alerts });
  } catch (err) {
    logger.error('Alerts fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// PATCH /api/alerts/:id — resolve alert
router.patch('/:id/resolve', async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { resolved: true, resolvedAt: new Date() },
      { new: true }
    );
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    res.json(alert);
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve alert' });
  }
});

module.exports = router;
