import React, { useState } from 'react';
import { Settings, Shield, Cpu, Info } from 'lucide-react';

export default function SettingsPage() {
  const [snifferKey, setSnifferKey] = useState('sniffer-shared-secret-key');
  const [backendUrl, setBackendUrl] = useState('http://localhost:3001');
  const [maxPackets, setMaxPackets] = useState(200);
  const [saved, setSaved] = useState(false);

  const save = () => {
    localStorage.setItem('ns_sniffer_key', snifferKey);
    localStorage.setItem('ns_backend_url', backendUrl);
    localStorage.setItem('ns_max_packets', maxPackets);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title"><Settings size={20} style={{ color: 'var(--neon-cyan)' }} />Settings</h1>
          <p className="page-subtitle">Configure NetSentinel dashboard preferences</p>
        </div>
      </div>

      <div style={{ maxWidth: 600, display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Connection settings */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title"><Cpu size={13} style={{ display: 'inline', marginRight: 6 }} />Connection</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Backend URL
              </label>
              <input className="input-field" style={{ width: '100%' }} value={backendUrl} onChange={e => setBackendUrl(e.target.value)} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Sniffer API Key
              </label>
              <input className="input-field" style={{ width: '100%' }} type="password" value={snifferKey} onChange={e => setSnifferKey(e.target.value)} />
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>Must match SNIFFER_KEY in backend/.env</p>
            </div>
          </div>
        </div>

        {/* Display settings */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title"><Shield size={13} style={{ display: 'inline', marginRight: 6 }} />Display</span>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Max live packets buffered: {maxPackets}
            </label>
            <input
              type="range" min="50" max="500" step="50"
              value={maxPackets}
              onChange={e => setMaxPackets(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--neon-cyan)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
              <span>50</span><span>500</span>
            </div>
          </div>
        </div>

        {/* About */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title"><Info size={13} style={{ display: 'inline', marginRight: 6 }} />About</span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              ['Application', 'NetSentinel v1.0'],
              ['Frontend', 'React 18 + Vite + Recharts'],
              ['Backend', 'Node.js + Express + Socket.io'],
              ['Database', 'MongoDB 6 + Mongoose'],
              ['Sniffer', 'Python 3 + Scapy'],
              ['License', 'MIT'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', gap: 24 }}>
                <span style={{ color: 'var(--text-muted)', minWidth: 100 }}>{k}</span>
                <span style={{ color: 'var(--neon-cyan)' }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        <button className="btn btn-primary" style={{ alignSelf: 'flex-start', padding: '9px 20px' }} onClick={save}>
          {saved ? '✅ Saved!' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}
