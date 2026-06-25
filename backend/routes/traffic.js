/**
 * GET /api/traffic       - Paginated list of packet logs with filters
 * GET /api/traffic/export - Download logs as CSV
 */

const express = require('express');
const router = express.Router();
const { query, validationResult } = require('express-validator');
const { TrafficLog } = require('../models');
const logger = require('../utils/logger');

const trafficFilters = [
  query('srcIp').optional().isIP(),
  query('protocol').optional().isString().isLength({ max: 10 }),
  query('limit').optional().isInt({ min: 1, max: 500 }).toInt(),
  query('malicious').optional().isBoolean().toBoolean(),
];

// GET /api/traffic
router.get('/', trafficFilters, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { srcIp, protocol, malicious, limit = 100 } = req.query;
    const filter = {};

    if (srcIp) filter.srcIp = srcIp;
    if (protocol) filter.protocol = protocol.toUpperCase();
    if (malicious !== undefined) filter.isMalicious = malicious;

    const logs = await TrafficLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json({ count: logs.length, data: logs });
  } catch (err) {
    logger.error('Traffic fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch traffic logs' });
  }
});

// GET /api/traffic/export — CSV download
router.get('/export', async (req, res) => {
  try {
    const logs = await TrafficLog.find()
      .sort({ timestamp: -1 })
      .limit(10000)
      .lean();

    const header = 'Timestamp,SrcIP,DstIP,SrcPort,DstPort,Protocol,Size,Flags,Malicious\n';
    const rows = logs.map(l =>
      [
        new Date(l.timestamp).toISOString(),
        l.srcIp,
        l.dstIp,
        l.srcPort || '',
        l.dstPort || '',
        l.protocol,
        l.size,
        l.flags || '',
        l.isMalicious,
      ].join(',')
    );

    const csv = header + rows.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="netsentinel-traffic-${Date.now()}.csv"`);
    res.send(csv);
  } catch (err) {
    logger.error('CSV export error:', err);
    res.status(500).json({ error: 'Failed to export logs' });
  }
});

module.exports = router;
