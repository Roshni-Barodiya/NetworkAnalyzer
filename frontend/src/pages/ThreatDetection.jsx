import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, RefreshCw, Filter } from 'lucide-react';
import { SeverityBadge } from '../components/Badges';
import { api } from '../utils/api';
import { formatDistanceToNow } from 'date-fns';

const ALERT_ICONS = {
  PORT_SCAN: '🔍',
  DDOS: '💥',
  BRUTE_FORCE: '🔑',
  ABNORMAL_PACKET_SIZE: '📦',
  SUSPICIOUS_PROTOCOL: '🔮',
};

const ALERT_DESCRIPTIONS = {
  PORT_SCAN: 'A single IP is probing multiple ports, indicating reconnaissance activity.',
  DDOS: 'Abnormally high packet rate from a single source — possible denial of service attack.',
  BRUTE_FORCE: 'Repeated connection attempts to a secure service port (SSH/RDP).',
  ABNORMAL_PACKET_SIZE: 'Packet size outside normal boundaries, possibly a fragmentation attack.',
  SUSPICIOUS_PROTOCOL: 'Non-standard or unrecognized network protocol detected.',
};

export default function ThreatDetection({ liveAlerts }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showResolved, setShowResolved] = useState(false);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100, resolved: showResolved };
      if (severityFilter) params.severity = severityFilter;
      if (typeFilter) params.type = typeFilter;
      const data = await api.getAlerts(params);
      setAlerts(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [severityFilter, typeFilter, showResolved]);

  useEffect(() => { loadAlerts(); }, [loadAlerts]);

  useEffect(() => {
    if (liveAlerts.length > 0) {
      setAlerts(prev => {
        const ids = new Set(prev.map(a => a._id));
        const incoming = liveAlerts.filter(a => !ids.has(a._id));
        return [...incoming, ...prev];
      });
    }
  }, [liveAlerts]);

  const handleResolve = async (id) => {
    try {
      await api.resolveAlert(id);
      setAlerts(prev => prev.filter(a => a._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const highCount = alerts.filter(a => a.severity === 'high').length;
  const medCount = alerts.filter(a => a.severity === 'medium').length;
  const lowCount = alerts.filter(a => a.severity === 'low').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <ShieldAlert size={20} style={{ color: 'var(--neon-red)' }} />
            Threat Detection
          </h1>
          <p className="page-subtitle">IDS alerts and intrusion events</p>
        </div>
        <button className="btn btn-ghost" onClick={loadAlerts}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Severity summary */}
      <div className="stat-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card red">
          <div className="stat-label">High Severity</div>
          <div className="stat-value red">{highCount}</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-label">Medium Severity</div>
          <div className="stat-value amber">{medCount}</div>
        </div>
        <div className="stat-card cyan">
          <div className="stat-label">Low Severity</div>
          <div className="stat-value cyan">{lowCount}</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Total Active</div>
          <div className="stat-value green">{alerts.length}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar" style={{ marginBottom: 16 }}>
        <Filter size={13} style={{ color: 'var(--text-muted)' }} />
        <select className="input-field" value={severityFilter} onChange={e => setSeverityFilter(e.target.value)} style={{ width: 140 }}>
          <option value="">All severities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select className="input-field" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ width: 180 }}>
          <option value="">All types</option>
          <option value="PORT_SCAN">Port Scan</option>
          <option value="DDOS">DDoS</option>
          <option value="BRUTE_FORCE">Brute Force</option>
          <option value="ABNORMAL_PACKET_SIZE">Abnormal Size</option>
          <option value="SUSPICIOUS_PROTOCOL">Suspicious Protocol</option>
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={showResolved}
            onChange={e => setShowResolved(e.target.checked)}
            style={{ accentColor: 'var(--neon-cyan)' }}
          />
          Show resolved
        </label>
      </div>

      {/* Alert cards */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 48 }}><span className="spinner" /></div>
      ) : alerts.length === 0 ? (
        <div className="panel">
          <div className="empty-state">
            <ShieldAlert size={40} />
            <p style={{ marginTop: 12 }}>No threats detected matching these filters.</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {alerts.map((alert, i) => (
            <div
              key={alert._id || i}
              className={`panel ${alert._new ? 'new-alert-row' : ''}`}
              style={{
                padding: '16px 20px',
                borderLeft: `3px solid ${
                  alert.severity === 'high' ? 'var(--neon-red)'
                    : alert.severity === 'medium' ? 'var(--neon-amber)'
                    : 'var(--neon-cyan)'
                }`,
                opacity: alert.resolved ? 0.5 : 1,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <span style={{ fontSize: 24 }}>{ALERT_ICONS[alert.type] || '⚠️'}</span>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                    <SeverityBadge severity={alert.severity} />
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      letterSpacing: '0.05em',
                    }}>
                      {alert.type?.replace(/_/g, ' ')}
                    </span>
                    {alert.resolved && (
                      <span style={{ fontSize: 10, color: 'var(--neon-green)', marginLeft: 4 }}>✓ RESOLVED</span>
                    )}
                  </div>

                  <p style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 6 }}>
                    {alert.message}
                  </p>

                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                    {ALERT_DESCRIPTIONS[alert.type]}
                  </p>

                  <div style={{ display: 'flex', gap: 20, fontSize: 11, fontFamily: 'var(--font-mono)' }}>
                    <span>
                      <span style={{ color: 'var(--text-muted)' }}>SOURCE  </span>
                      <span style={{ color: 'var(--neon-red)' }}>{alert.srcIp}</span>
                    </span>
                    <span>
                      <span style={{ color: 'var(--text-muted)' }}>WHEN  </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {alert.timestamp
                          ? formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })
                          : '—'}
                      </span>
                    </span>
                    {alert.details && (
                      <span>
                        <span style={{ color: 'var(--text-muted)' }}>DETAILS  </span>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {Object.entries(alert.details)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(' · ')}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {!alert.resolved && (
                  <button
                    className="btn btn-ghost"
                    style={{ flexShrink: 0 }}
                    onClick={() => handleResolve(alert._id)}
                  >
                    Resolve
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
