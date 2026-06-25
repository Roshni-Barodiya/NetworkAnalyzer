/**
 * MongoDB Schema Setup
 * Run with: mongosh < database/schema.js
 */

use('netsentinel');

// ─── Create collections with validation ──────────────────────────────────────

db.createCollection('traffic_logs', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['srcIp', 'dstIp', 'protocol', 'size'],
      properties: {
        srcIp: { bsonType: 'string', description: 'Source IP address' },
        dstIp: { bsonType: 'string', description: 'Destination IP address' },
        protocol: { bsonType: 'string', description: 'Network protocol' },
        size: { bsonType: 'int', minimum: 0, maximum: 65535 },
        isMalicious: { bsonType: 'bool' },
        timestamp: { bsonType: 'date' },
      },
    },
  },
});

db.createCollection('alerts', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['type', 'severity', 'srcIp', 'message'],
      properties: {
        type: {
          bsonType: 'string',
          enum: ['PORT_SCAN', 'DDOS', 'BRUTE_FORCE', 'ABNORMAL_PACKET_SIZE', 'SUSPICIOUS_PROTOCOL'],
        },
        severity: { bsonType: 'string', enum: ['low', 'medium', 'high'] },
        srcIp: { bsonType: 'string' },
        message: { bsonType: 'string' },
        resolved: { bsonType: 'bool' },
      },
    },
  },
});

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Traffic indexes
db.traffic_logs.createIndex({ timestamp: -1 });
db.traffic_logs.createIndex({ srcIp: 1, timestamp: -1 });
db.traffic_logs.createIndex({ protocol: 1 });
db.traffic_logs.createIndex({ isMalicious: 1 });
// TTL: auto-delete logs after 7 days
db.traffic_logs.createIndex({ timestamp: 1 }, { expireAfterSeconds: 604800 });

// Alert indexes
db.alerts.createIndex({ timestamp: -1 });
db.alerts.createIndex({ severity: 1 });
db.alerts.createIndex({ resolved: 1 });
db.alerts.createIndex({ srcIp: 1 });
// TTL: auto-delete resolved alerts after 30 days
db.alerts.createIndex({ timestamp: 1 }, { expireAfterSeconds: 2592000 });

print('✅ NetSentinel schema and indexes created');
