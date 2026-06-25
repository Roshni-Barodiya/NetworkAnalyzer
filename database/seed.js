/**
 * Seed Script — Populates MongoDB with realistic sample data
 * Run with: node database/seed.js
 */

require('dotenv').config({ path: '../backend/.env' });
const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/netsentinel';

const { TrafficLog, Alert } = require('../backend/models');

const SAMPLE_IPS = [
  '192.168.1.1', '192.168.1.50', '192.168.1.100', '192.168.1.200',
  '10.0.0.2', '10.0.0.10', '172.16.0.5',
  '45.33.32.156', '23.239.9.187', '104.236.179.241',
];

const PROTOCOLS = ['TCP', 'UDP', 'ICMP', 'DNS', 'TCP', 'TCP', 'HTTPS'];
const PORTS = [80, 443, 22, 3306, 8080, 25, 53, 3389, 21, 8443];
const FLAGS = ['SYN', 'ACK', 'SYN-ACK', 'FIN', null, null, null];

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate(hoursAgo = 24) {
  return new Date(Date.now() - Math.random() * hoursAgo * 3600 * 1000);
}

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Clear existing data
  await TrafficLog.deleteMany({});
  await Alert.deleteMany({});
  console.log('🗑️  Cleared existing data');

  // ─── Generate 500 traffic logs ────────────────────────────────────────────
  const logs = [];
  for (let i = 0; i < 500; i++) {
    const srcIp = rand(SAMPLE_IPS);
    const isMalicious = srcIp.startsWith('45.') || srcIp.startsWith('23.') || srcIp.startsWith('104.');
    logs.push({
      srcIp,
      dstIp: `192.168.1.${randInt(1, 254)}`,
      srcPort: randInt(1024, 65535),
      dstPort: rand(PORTS),
      protocol: rand(PROTOCOLS),
      size: randInt(64, 1500),
      flags: rand(FLAGS),
      ttl: rand([64, 128, 255]),
      isMalicious,
      timestamp: randomDate(24),
    });
  }
  await TrafficLog.insertMany(logs);
  console.log(`📦 Inserted ${logs.length} traffic logs`);

  // ─── Generate sample alerts ───────────────────────────────────────────────
  const alertTypes = ['PORT_SCAN', 'DDOS', 'BRUTE_FORCE', 'ABNORMAL_PACKET_SIZE', 'SUSPICIOUS_PROTOCOL'];
  const severities = ['high', 'high', 'medium', 'medium', 'low'];
  const alerts = [
    {
      type: 'PORT_SCAN',
      severity: 'high',
      srcIp: '45.33.32.156',
      message: 'Port scan detected from 45.33.32.156 — 47 unique ports targeted',
      details: { portsScanned: 47, windowSeconds: 60 },
      timestamp: randomDate(2),
    },
    {
      type: 'DDOS',
      severity: 'high',
      srcIp: '23.239.9.187',
      message: 'DDoS flood detected from 23.239.9.187 — 218 packets in 10s',
      details: { packetCount: 218, windowSeconds: 10 },
      timestamp: randomDate(4),
    },
    {
      type: 'BRUTE_FORCE',
      severity: 'high',
      srcIp: '104.236.179.241',
      message: 'Brute force attempt from 104.236.179.241 on port 22 — 35 SYN packets',
      details: { port: 22, attempts: 35, windowSeconds: 60 },
      timestamp: randomDate(6),
    },
    {
      type: 'ABNORMAL_PACKET_SIZE',
      severity: 'medium',
      srcIp: '45.33.32.156',
      message: 'Abnormally large packet from 45.33.32.156 — 65200 bytes',
      details: { size: 65200, threshold: 65000 },
      timestamp: randomDate(8),
      resolved: true,
      resolvedAt: randomDate(1),
    },
    {
      type: 'SUSPICIOUS_PROTOCOL',
      severity: 'medium',
      srcIp: '23.239.9.187',
      message: 'Unknown protocol "RAWSOCKET" detected from 23.239.9.187',
      details: { protocol: 'RAWSOCKET' },
      timestamp: randomDate(12),
    },
    {
      type: 'PORT_SCAN',
      severity: 'high',
      srcIp: '192.168.1.50',
      message: 'Port scan detected from 192.168.1.50 — 12 unique ports targeted',
      details: { portsScanned: 12, windowSeconds: 60 },
      timestamp: randomDate(18),
      resolved: true,
      resolvedAt: randomDate(6),
    },
  ];

  await Alert.insertMany(alerts);
  console.log(`🚨 Inserted ${alerts.length} alerts`);

  console.log('\n✅ Seed complete! Start the backend and open the dashboard.');
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
