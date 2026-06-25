import React, { useState, useEffect, useCallback } from 'react';
import { ScrollText, Download, RefreshCw, Search } from 'lucide-react';
import TrafficTable from '../components/TrafficTable';
import { api } from '../utils/api';

export default function LogHistory() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState({ limit: 200 });

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getTraffic(params);
      setLogs(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { loadLogs(); }, [loadLogs]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <ScrollText size={20} style={{ color: 'var(--neon-cyan)' }} />
            Log History
          </h1>
          <p className="page-subtitle">Full packet history stored in MongoDB</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost" onClick={loadLogs}>
            <RefreshCw size={13} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={api.exportCsv}>
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      {/* Quick filter bar for DB query */}
      <div className="panel" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Search size={13} style={{ color: 'var(--text-muted)' }} />
          <input
            className="input-field"
            placeholder="Source IP..."
            onChange={e => setParams(p => ({ ...p, srcIp: e.target.value || undefined }))}
          />
          <select
            className="input-field"
            style={{ width: 130 }}
            onChange={e => setParams(p => ({ ...p, protocol: e.target.value || undefined }))}
          >
            <option value="">All protocols</option>
            {['TCP', 'UDP', 'ICMP', 'DNS', 'HTTPS'].map(pr => (
              <option key={pr} value={pr}>{pr}</option>
            ))}
          </select>
          <select
            className="input-field"
            style={{ width: 140 }}
            onChange={e => setParams(p => ({ ...p, malicious: e.target.value || undefined }))}
          >
            <option value="">All traffic</option>
            <option value="true">Malicious only</option>
            <option value="false">Clean only</option>
          </select>
          <select
            className="input-field"
            style={{ width: 110 }}
            value={params.limit}
            onChange={e => setParams(p => ({ ...p, limit: e.target.value }))}
          >
            <option value={100}>100 rows</option>
            <option value={200}>200 rows</option>
            <option value={500}>500 rows</option>
          </select>
          <button className="btn btn-primary" onClick={loadLogs}>
            <Search size={12} /> Query
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48 }}><span className="spinner" /></div>
      ) : (
        <TrafficTable packets={logs} title={`${logs.length} Records`} showFilter={false} />
      )}
    </div>
  );
}
