import React, { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Activity, Shield, AlertTriangle, Zap, Download, RefreshCw } from 'lucide-react';
import { api } from '../utils/api';
import AlertsPanel from '../components/AlertsPanel';

const CHART_COLORS = {
  total: '#00d4ff',
  malicious: '#ff2d55',
  safe: '#00ff88',
};

const PIE_COLORS = ['#00d4ff', '#00ff88', '#9d4edd', '#ffb800', '#ff2d55', '#06b6d4'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <p style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {p.value.toLocaleString()}
        </p>
      ))}
    </div>
  );
}

export default function Dashboard({ liveAlerts, packetRate }) {
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [statsData, alertsData] = await Promise.all([
        api.getStats(),
        api.getAlerts({ limit: 10 }),
      ]);
      setStats(statsData);
      setAlerts(alertsData.data || []);
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Merge live alerts with fetched alerts
  useEffect(() => {
    if (liveAlerts.length > 0) {
      setAlerts(prev => {
        const ids = new Set(prev.map(a => a._id));
        const newOnes = liveAlerts.filter(a => !ids.has(a._id));
        return [...newOnes, ...prev].slice(0, 20);
      });
    }
  }, [liveAlerts]);

  const handleResolve = (id) => {
    setAlerts(prev => prev.filter(a => a._id !== id));
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <span className="spinner" />
      </div>
    );
  }

  const summary = stats?.summary || {};
  const hourly = stats?.hourlyTrend || [];
  const protocols = stats?.protocolDistribution || [];
  const topIps = stats?.topSourceIps || [];
  const severities = stats?.alertsBySeverity || {};

  return (
    <div>
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Activity size={20} style={{ color: 'var(--neon-cyan)' }} />
            Dashboard
          </h1>
          <p className="page-subtitle">Network overview — last 24 hours</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost" onClick={loadData}>
            <RefreshCw size={13} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={api.exportCsv}>
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="stat-grid">
        <div className="stat-card cyan">
          <div className="stat-label">Total Packets</div>
          <div className="stat-value cyan">{(summary.totalPackets || 0).toLocaleString()}</div>
          <div className="stat-sub">Last 24 hours</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Malicious</div>
          <div className="stat-value red">{(summary.maliciousCount || 0).toLocaleString()}</div>
          <div className="stat-sub">{summary.maliciousRate || 0}% of traffic</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-label">Active Alerts</div>
          <div className="stat-value amber">{summary.totalAlerts || 0}</div>
          <div className="stat-sub">
            🔴 {severities.high || 0} high  🟡 {severities.medium || 0} med  🔵 {severities.low || 0} low
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Packet Rate</div>
          <div className="stat-value green">{packetRate}</div>
          <div className="stat-sub">packets / second (live)</div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid-2" style={{ marginBottom: 16 }}>
        {/* Hourly traffic trend */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Traffic Trend (24h)</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={hourly} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="malGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff2d55" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ff2d55" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="hour"
                tickFormatter={h => h ? h.slice(11, 16) : ''}
                tick={{ fill: '#475569', fontSize: 10 }}
                axisLine={false} tickLine={false}
              />
              <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="total" name="Total" stroke="#00d4ff" fill="url(#totalGrad)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="malicious" name="Malicious" stroke="#ff2d55" fill="url(#malGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Protocol distribution */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Protocol Distribution</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={protocols}
                dataKey="count"
                nameKey="protocol"
                cx="40%"
                cy="50%"
                outerRadius={75}
                strokeWidth={0}
              >
                {protocols.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val, name) => [val.toLocaleString(), name]}
                contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-accent)', borderRadius: 6, fontSize: 12 }}
              />
              <Legend
                formatter={(val) => <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{val}</span>}
                layout="vertical"
                align="right"
                verticalAlign="middle"
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom row: Top IPs + Alerts */}
      <div className="grid-2">
        {/* Top Source IPs */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">Top Source IPs</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={topIps.slice(0, 7)}
              layout="vertical"
              margin={{ top: 0, right: 40, left: 10, bottom: 0 }}
            >
              <XAxis type="number" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="ip"
                tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                axisLine={false} tickLine={false} width={115}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Packets" fill="#00d4ff" radius={[0, 3, 3, 0]} />
              <Bar dataKey="malicious" name="Malicious" fill="#ff2d55" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Alerts panel */}
        <AlertsPanel alerts={alerts} onResolve={handleResolve} maxHeight="260px" />
      </div>
    </div>
  );
}
