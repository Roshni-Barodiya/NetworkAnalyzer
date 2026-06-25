import React from 'react';
import { Radio } from 'lucide-react';
import TrafficTable from '../components/TrafficTable';

export default function LiveTraffic({ livePackets, connected, packetRate }) {
  const maliciousCount = livePackets.filter(p => p.isMalicious).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Radio size={20} style={{ color: 'var(--neon-cyan)' }} />
            Live Traffic Monitor
          </h1>
          <p className="page-subtitle">Real-time packet feed via WebSocket</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className={`live-dot ${!connected ? 'offline' : ''}`} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-secondary)' }}>
            {connected ? `${packetRate} pkt/s` : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Mini stats bar */}
      <div style={{
        display: 'flex',
        gap: 16,
        marginBottom: 20,
        background: 'var(--bg-panel)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '12px 20px',
      }}>
        {[
          { label: 'Buffered Packets', value: livePackets.length, color: 'var(--neon-cyan)' },
          { label: 'Malicious', value: maliciousCount, color: 'var(--neon-red)' },
          { label: 'Rate', value: `${packetRate}/s`, color: 'var(--neon-green)' },
          { label: 'Status', value: connected ? 'LIVE' : 'OFFLINE', color: connected ? 'var(--neon-green)' : 'var(--text-muted)' },
        ].map(s => (
          <div key={s.label}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>
              {s.label}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: s.color }}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {!connected && (
        <div style={{
          background: 'rgba(255, 184, 0, 0.08)',
          border: '1px solid rgba(255, 184, 0, 0.2)',
          borderRadius: 6,
          padding: '10px 16px',
          marginBottom: 16,
          fontSize: 13,
          color: 'var(--neon-amber)',
        }}>
          ⚠️ WebSocket disconnected. Attempting to reconnect to backend...
        </div>
      )}

      <TrafficTable
        packets={livePackets}
        title="Live Packet Feed"
        showFilter={true}
      />
    </div>
  );
}
