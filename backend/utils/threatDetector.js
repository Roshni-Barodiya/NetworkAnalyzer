/**
 * Threat Detection Engine (IDS)
 * 
 * Stateful in-memory tracker for:
 * - Port scanning detection
 * - DDoS / flood detection
 * - Brute force detection
 * - Abnormal packet size detection
 * - Suspicious protocol detection
 */

const logger = require('./logger');

// ─── In-memory state (survives between packets in a time window) ──────────────
const state = {
  // { ip: Set<port> }
  portScanTracker: new Map(),
  // { ip: { count, firstSeen } }
  ddosTracker: new Map(),
  // { ip: { count, firstSeen } }
  bruteForceTracker: new Map(),
};

// Clean up stale entries every 2 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of state.ddosTracker) {
    if (now - data.firstSeen > 10_000) state.ddosTracker.delete(ip);
  }
  for (const [ip, data] of state.portScanTracker) {
    if (now - data.firstSeen > 60_000) state.portScanTracker.delete(ip);
  }
  for (const [ip, data] of state.bruteForceTracker) {
    if (now - data.firstSeen > 60_000) state.bruteForceTracker.delete(ip);
  }
}, 120_000);

// ─── Known safe protocols ─────────────────────────────────────────────────────
const KNOWN_PROTOCOLS = new Set(['TCP', 'UDP', 'ICMP', 'DNS', 'HTTP', 'HTTPS', 'ARP', 'FTP', 'SSH', 'SMTP']);
const BRUTE_FORCE_PORTS = new Set([22, 3389, 21, 23, 3306, 5432]);

/**
 * Analyze a single packet and return any generated alerts.
 * @param {Object} packet - Parsed packet object from sniffer
 * @returns {Array} alerts - Array of alert objects (may be empty)
 */
function analyzePacket(packet) {
  const alerts = [];
  const now = Date.now();
  const { srcIp, dstPort, protocol, size, flags } = packet;

  // ── 1. Port Scan Detection ──────────────────────────────────────────────
  if (dstPort && srcIp) {
    if (!state.portScanTracker.has(srcIp)) {
      state.portScanTracker.set(srcIp, { ports: new Set(), firstSeen: now });
    }
    const tracker = state.portScanTracker.get(srcIp);
    tracker.ports.add(dstPort);

    if (tracker.ports.size >= 10 && now - tracker.firstSeen <= 60_000) {
      alerts.push({
        type: 'PORT_SCAN',
        severity: 'high',
        srcIp,
        message: `Port scan detected from ${srcIp} — ${tracker.ports.size} unique ports targeted`,
        details: { portsScanned: tracker.ports.size, windowSeconds: 60 },
      });
      // Reset to avoid duplicate alerts every packet
      state.portScanTracker.set(srcIp, { ports: new Set(), firstSeen: now });
    }
  }

  // ── 2. DDoS / Flood Detection ───────────────────────────────────────────
  if (srcIp) {
    if (!state.ddosTracker.has(srcIp)) {
      state.ddosTracker.set(srcIp, { count: 0, firstSeen: now });
    }
    const ddos = state.ddosTracker.get(srcIp);
    ddos.count++;

    if (ddos.count >= 100 && now - ddos.firstSeen <= 10_000) {
      alerts.push({
        type: 'DDOS',
        severity: 'high',
        srcIp,
        message: `DDoS flood detected from ${srcIp} — ${ddos.count} packets in 10s`,
        details: { packetCount: ddos.count, windowSeconds: 10 },
      });
      state.ddosTracker.set(srcIp, { count: 0, firstSeen: now });
    }
  }

  // ── 3. Brute Force Detection ────────────────────────────────────────────
  if (srcIp && BRUTE_FORCE_PORTS.has(dstPort) && flags === 'SYN') {
    if (!state.bruteForceTracker.has(srcIp)) {
      state.bruteForceTracker.set(srcIp, { count: 0, firstSeen: now });
    }
    const brute = state.bruteForceTracker.get(srcIp);
    brute.count++;

    if (brute.count >= 20 && now - brute.firstSeen <= 60_000) {
      alerts.push({
        type: 'BRUTE_FORCE',
        severity: 'high',
        srcIp,
        message: `Brute force attempt from ${srcIp} on port ${dstPort} — ${brute.count} SYN packets`,
        details: { port: dstPort, attempts: brute.count, windowSeconds: 60 },
      });
      state.bruteForceTracker.set(srcIp, { count: 0, firstSeen: now });
    }
  }

  // ── 4. Abnormal Packet Size ──────────────────────────────────────────────
  if (size) {
    if (size > 65000) {
      alerts.push({
        type: 'ABNORMAL_PACKET_SIZE',
        severity: 'medium',
        srcIp,
        message: `Abnormally large packet from ${srcIp} — ${size} bytes (possible fragmentation attack)`,
        details: { size, threshold: 65000 },
      });
    } else if (size < 20 && protocol === 'TCP') {
      alerts.push({
        type: 'ABNORMAL_PACKET_SIZE',
        severity: 'low',
        srcIp,
        message: `Suspiciously small TCP packet from ${srcIp} — ${size} bytes`,
        details: { size },
      });
    }
  }

  // ── 5. Suspicious Protocol ───────────────────────────────────────────────
  if (protocol && !KNOWN_PROTOCOLS.has(protocol.toUpperCase())) {
    alerts.push({
      type: 'SUSPICIOUS_PROTOCOL',
      severity: 'medium',
      srcIp,
      message: `Unknown protocol "${protocol}" detected from ${srcIp}`,
      details: { protocol },
    });
  }

  if (alerts.length > 0) {
    logger.warn(`🚨 ${alerts.length} alert(s) generated for ${srcIp}`);
  }

  return alerts;
}

module.exports = { analyzePacket };
