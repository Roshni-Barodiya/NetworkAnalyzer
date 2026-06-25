const mongoose = require('mongoose');

// ─── Traffic Log Schema ───────────────────────────────────────────────────────
const trafficLogSchema = new mongoose.Schema(
  {
    srcIp:       { type: String, required: true },
    dstIp:       { type: String, required: true },
    srcPort:     { type: Number },
    dstPort:     { type: Number },
    protocol:    { type: String, required: true, uppercase: true },
    size:        { type: Number, required: true },
    flags:       { type: String },
    ttl:         { type: Number },
    isMalicious: { type: Boolean, default: false },
    timestamp:   { type: Date, default: Date.now },
    country:     { type: String },
    city:        { type: String },
    isp:         { type: String },
  },
  { versionKey: false }
);

// All indexes defined HERE only — not with "index: true" on the field
trafficLogSchema.index({ srcIp: 1 });
trafficLogSchema.index({ dstPort: 1 });
trafficLogSchema.index({ protocol: 1 });
trafficLogSchema.index({ isMalicious: 1 });
trafficLogSchema.index({ timestamp: -1 });
trafficLogSchema.index({ srcIp: 1, timestamp: -1 });
// Auto-delete logs after 7 days
trafficLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 604800 });

// ─── Alert Schema ─────────────────────────────────────────────────────────────
const alertSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ['PORT_SCAN', 'DDOS', 'BRUTE_FORCE', 'ABNORMAL_PACKET_SIZE', 'SUSPICIOUS_PROTOCOL'],
    },
    severity:   { type: String, required: true, enum: ['low', 'medium', 'high'] },
    srcIp:      { type: String, required: true },
    message:    { type: String, required: true },
    details:    { type: mongoose.Schema.Types.Mixed },
    resolved:   { type: Boolean, default: false },
    resolvedAt: { type: Date },
    timestamp:  { type: Date, default: Date.now },
  },
  { versionKey: false }
);

alertSchema.index({ severity: 1 });
alertSchema.index({ resolved: 1 });
alertSchema.index({ srcIp: 1 });
alertSchema.index({ timestamp: -1 });
// Auto-delete alerts after 30 days
alertSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 });

const TrafficLog = mongoose.model('TrafficLog', trafficLogSchema);
const Alert      = mongoose.model('Alert', alertSchema);

module.exports = { TrafficLog, Alert };