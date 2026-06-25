import React from 'react';

export function ProtocolBadge({ protocol }) {
  const p = (protocol || 'UNKNOWN').toUpperCase();
  const cls = ['TCP', 'UDP', 'ICMP', 'DNS', 'HTTPS'].includes(p)
    ? `badge badge-${p.toLowerCase()}`
    : 'badge badge-unknown';
  return <span className={cls}>{p}</span>;
}

export function SeverityBadge({ severity }) {
  const s = (severity || 'low').toLowerCase();
  return <span className={`badge badge-${s}`}>{s.toUpperCase()}</span>;
}

export function IpCell({ ip, isMalicious }) {
  return (
    <span style={{
      fontFamily: 'var(--font-mono)',
      color: isMalicious ? 'var(--neon-red)' : 'var(--text-primary)',
    }}>
      {isMalicious && <span style={{ marginRight: 4 }}>⚠</span>}
      {ip}
    </span>
  );
}
