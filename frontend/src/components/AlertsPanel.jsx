import React from 'react';
import { SeverityBadge } from './Badges';
import { ShieldAlert, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { api } from '../utils/api';

const ALERT_ICONS = {
  PORT_SCAN: '🔍',
  DDOS: '💥',
  BRUTE_FORCE: '🔑',
  ABNORMAL_PACKET_SIZE: '📦',
  SUSPICIOUS_PROTOCOL: '🔮',
};

export default function AlertsPanel({ alerts, onResolve, maxHeight = '420px' }) {
  const handleResolve = async (alertId) => {
    try {
      await api.resolveAlert(alertId);
      onResolve?.(alertId);
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  if (!alerts || alerts.length === 0) {
    return (
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">Active Alerts</span>
        </div>
        <div className="empty-state">
          <ShieldAlert size={32} />
          <p style={{ marginTop: 8 }}>No active alerts</p>
        </div>
      </div>
    );
  }

  return (
    <div className="panel" style={{ overflow: 'hidden' }}>
      <div className="panel-header">
        <span className="panel-title">Active Alerts</span>
        <span className="badge badge-high">{alerts.length} ACTIVE</span>
      </div>

      <div style={{ maxHeight, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {alerts.map((alert, i) => (
          <div
            key={alert._id || i}
            className={alert._new ? 'new-alert-row' : ''}
            style={{
              background: 'var(--bg-deep)',
              border: `1px solid ${
                alert.severity === 'high'
                  ? 'rgba(255, 45, 85, 0.3)'
                  : alert.severity === 'medium'
                  ? 'rgba(255, 184, 0, 0.2)'
                  : 'var(--border)'
              }`,
              borderRadius: '6px',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
            }}
          >
            <span style={{ fontSize: '18px', flexShrink: 0 }}>
              {ALERT_ICONS[alert.type] || '⚠️'}
            </span>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <SeverityBadge severity={alert.severity} />
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  color: 'var(--text-muted)',
                  letterSpacing: '0.05em',
                }}>
                  {alert.type?.replace(/_/g, ' ')}
                </span>
              </div>

              <p style={{ fontSize: '12px', color: 'var(--text-primary)', marginBottom: 4 }}>
                {alert.message}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: 'var(--neon-red)',
                }}>
                  {alert.srcIp}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {alert.timestamp
                    ? formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })
                    : ''}
                </span>
              </div>
            </div>

            <button
              className="btn btn-ghost"
              style={{ flexShrink: 0, padding: '4px 8px' }}
              onClick={() => handleResolve(alert._id)}
              title="Mark as resolved"
            >
              <Check size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
