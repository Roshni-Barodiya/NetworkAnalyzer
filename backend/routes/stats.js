/**
 * GET /api/stats — Analytics dashboard data
 * Returns traffic volume, top IPs, protocol distribution, hourly trends
 */

const express = require('express');
const router = express.Router();
const { TrafficLog, Alert } = require('../models');
const logger = require('../utils/logger');

router.get('/', async (req, res) => {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000); // last 24h

    const [
      totalPackets,
      maliciousCount,
      totalAlerts,
      protocolDist,
      topSrcIps,
      topDstPorts,
      hourlyTrend,
      alertsBySeverity,
    ] = await Promise.all([
      // Total packets in last 24h
      TrafficLog.countDocuments({ timestamp: { $gte: since } }),

      // Malicious packets in last 24h
      TrafficLog.countDocuments({ timestamp: { $gte: since }, isMalicious: true }),

      // Total unresolved alerts
      Alert.countDocuments({ resolved: false }),

      // Protocol distribution
      TrafficLog.aggregate([
        { $match: { timestamp: { $gte: since } } },
        { $group: { _id: '$protocol', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Top source IPs
      TrafficLog.aggregate([
        { $match: { timestamp: { $gte: since } } },
        { $group: { _id: '$srcIp', count: { $sum: 1 }, malicious: { $sum: { $cond: ['$isMalicious', 1, 0] } } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Top destination ports
      TrafficLog.aggregate([
        { $match: { timestamp: { $gte: since }, dstPort: { $exists: true } } },
        { $group: { _id: '$dstPort', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Hourly traffic trend (last 24 buckets)
      TrafficLog.aggregate([
        { $match: { timestamp: { $gte: since } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%dT%H:00:00Z', date: '$timestamp' },
            },
            total: { $sum: 1 },
            malicious: { $sum: { $cond: ['$isMalicious', 1, 0] } },
            avgSize: { $avg: '$size' },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Alerts by severity
      Alert.aggregate([
        { $match: { resolved: false } },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
    ]);

    res.json({
      summary: {
        totalPackets,
        maliciousCount,
        totalAlerts,
        maliciousRate: totalPackets > 0 ? ((maliciousCount / totalPackets) * 100).toFixed(2) : 0,
      },
      protocolDistribution: protocolDist.map(d => ({ protocol: d._id, count: d.count })),
      topSourceIps: topSrcIps.map(d => ({ ip: d._id, count: d.count, malicious: d.malicious })),
      topDestPorts: topDstPorts.map(d => ({ port: d._id, count: d.count })),
      hourlyTrend: hourlyTrend.map(d => ({
        hour: d._id,
        total: d.total,
        malicious: d.malicious,
        avgSize: Math.round(d.avgSize || 0),
      })),
      alertsBySeverity: alertsBySeverity.reduce((acc, d) => {
        acc[d._id] = d.count;
        return acc;
      }, { low: 0, medium: 0, high: 0 }),
    });
  } catch (err) {
    logger.error('Stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;
