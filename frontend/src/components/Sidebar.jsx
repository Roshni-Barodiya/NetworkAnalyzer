import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Radio, ShieldAlert, ScrollText, Settings, Wifi, WifiOff } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/live', label: 'Live Traffic', icon: Radio },
  { to: '/threats', label: 'Threats', icon: ShieldAlert },
  { to: '/logs', label: 'Log History', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ connected, packetRate }) {
  return (
    <aside className="sidebar">
      <div style={{ padding: '20px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
          <span style={{ fontSize: '20px' }}>🛡️</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '14px', color: 'var(--neon-cyan)', letterSpacing: '0.05em' }}>
            NetSentinel
          </span>
        </div>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', paddingLeft: '30px' }}>Network Analyzer v1.0</div>
      </div>

      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span className={`live-dot ${!connected ? 'offline' : ''}`} />
        <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
          {connected ? `LIVE · ${packetRate}/s` : 'DISCONNECTED'}
        </span>
      </div>

      <nav style={{ padding: '12px 8px', flex: 1 }}>
        {NAV_ITEMS.map(({ to, label, icon: Icon, exact }) => (
          <NavLink key={to} to={to} end={exact} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '10px 12px', borderRadius: '6px', marginBottom: '2px',
            textDecoration: 'none', fontSize: '13px', fontWeight: 500, transition: 'all 0.15s',
            background: isActive ? 'rgba(0, 212, 255, 0.08)' : 'transparent',
            color: isActive ? 'var(--neon-cyan)' : 'var(--text-secondary)',
            borderLeft: isActive ? '2px solid var(--neon-cyan)' : '2px solid transparent',
          })}>
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
        {connected
          ? <><Wifi size={10} style={{ display: 'inline', marginRight: 4 }} />Backend connected</>
          : <><WifiOff size={10} style={{ display: 'inline', marginRight: 4 }} />Not connected</>}
      </div>
    </aside>
  );
}
