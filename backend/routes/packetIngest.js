/**
 * POST /api/packets/ingest
 * Receives packet data from Python sniffer.
 * Runs threat detection + GeoIP enrichment, saves to DB, emits via WebSocket.
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { TrafficLog, Alert } = require('../models');
const { analyzePacket } = require('../utils/threatDetector');
const { lookupIp } = require('../utils/geoip');
const logger = require('../utils/logger');

const verifySnifferKey = (req, res, next) => {
  const key = req.headers['x-sniffer-key'];
  if (!key || key !== process.env.SNIFFER_KEY) {
    return res.status(403).json({ error: 'Invalid sniffer key' });
  }
  next();
};

const packetValidation = [
  body('srcIp').isIP(),
  body('dstIp').isIP(),
  body('protocol').isString().isLength({ min: 1, max: 20 }),
  body('size').isInt({ min: 0, max: 65535 }),
  body('srcPort').optional().isInt({ min: 0, max: 65535 }),
  body('dstPort').optional().isInt({ min: 0, max: 65535 }),
];

router.post('/ingest', verifySnifferKey, packetValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const io = req.app.get('io');
    const packets = Array.isArray(req.body) ? req.body : [req.body];
    const savedPackets = [];
    const savedAlerts = [];

    for (const packetData of packets) {
      let geo = null;
      try { geo = await lookupIp(packetData.srcIp); } catch {}

      const detectedAlerts = analyzePacket(packetData);
      const isMalicious = detectedAlerts.length > 0;

      const log = await TrafficLog.create({
        ...packetData,
        isMalicious,
        country: geo?.country || null,
        city: geo?.city || null,
        isp: geo?.isp || null,
      });
      savedPackets.push(log);

      for (const alertData of detectedAlerts) {
        const alert = await Alert.create(alertData);
        savedAlerts.push(alert);
        io.to('alerts').emit('new:alert', alert);
        logger.warn(`Alert: ${alert.type} from ${alert.srcIp}`);
      }
      io.to('traffic').emit('new:packet', log);
    }

    res.status(201).json({ received: savedPackets.length, alerts: savedAlerts.length });
  } catch (err) {
    logger.error('Packet ingest error:', err);
    res.status(500).json({ error: 'Failed to process packet' });
  }
});

module.exports = router;
