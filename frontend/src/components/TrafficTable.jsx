import React, { useState, useMemo } from 'react';
import { ProtocolBadge, IpCell } from './Badges';
import { formatDistanceToNow } from 'date-fns';

export default function TrafficTable({ packets, title = 'Network Traffic', showFilter = true }) {
  const [ipFilter, setIpFilter] = useState('');
  const [protoFilter, setProtoFilter] = useState('');
  const [maliciousOnly, setMaliciousOnly] = useState(false);

  const filtered = useMemo(() => {
    return packets.filter(p => {
      if (ipFilter && !p.srcIp?.includes(ipFilter) && !p.dstIp?.includes(ipFilter)) return false;
      if (protoFilter && p.protocol?.toUpperCase() !== protoFilter) return false;
      if (maliciousOnly && !p.isMalicious) return false;
      return true;
    });
  }, [packets, ipFilter, protoFilter, maliciousOnly]);

  return (
    <div className="panel" style={{ overflow: 'hidden' }}>
      <div className="panel-header">
        <span className="panel-title">{title}</span>
        <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
          {filtered.length} packets
        </span>
      </div>

      {showFilter && (
        <div className="filter-bar">
          <input
            className="input-field"
            placeholder="Filter by IP..."
            value={ipFilter}
            onChange={e => setIpFilter(e.target.value)}
          />
          <select
            className="input-field"
            value={protoFilter}
            onChange={e => setProtoFilter(e.target.value)}
            style={{ minWidth: 'unset', width: '120px' }}
          >
            <option value="">All protocols</option>
            {['TCP', 'UDP', 'ICMP', 'DNS', 'HTTPS'].map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <label style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer',
          }}>
            <input
              type="checkbox"
              checked={maliciousOnly}
              onChange={e => setMaliciousOnly(e.target.checked)}
              style={{ accentColor: 'var(--neon-red)' }}
            />
            Malicious only
          </label>
        </div>
      )}

      <div style={{ overflowX: 'auto', maxHeight: '420px', overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div className="empty-state">
            <p>No packets match your filters.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>SRC IP</th>
                <th>DST IP</th>
                <th>PROTO</th>
                <th>SRC PORT</th>
                <th>DST PORT</th>
                <th>SIZE</th>
                <th>FLAGS</th>
                <th>TIME</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((pkt, i) => (
                <tr
                  key={pkt._id || i}
                  className={`${pkt.isMalicious ? 'malicious' : ''} ${pkt._new ? 'new-row' : ''}`}
                >
                  <td><IpCell ip={pkt.srcIp} isMalicious={pkt.isMalicious} /></td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px' }}>{pkt.dstIp}</td>
                  <td><ProtocolBadge protocol={pkt.protocol} /></td>
                  <td style={{ color: 'var(--text-muted)' }}>{pkt.srcPort ?? '—'}</td>
                  <td style={{ fontWeight: pkt.dstPort ? 600 : 400 }}>{pkt.dstPort ?? '—'}</td>
                  <td>
                    <span style={{ color: pkt.size > 1400 ? 'var(--neon-amber)' : 'var(--text-secondary)' }}>
                      {pkt.size}B
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{pkt.flags ?? '—'}</td>
                  <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {pkt.timestamp
                      ? formatDistanceToNow(new Date(pkt.timestamp), { addSuffix: true })
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
