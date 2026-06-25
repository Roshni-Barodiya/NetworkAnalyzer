import React from 'react';

const TYPE_STYLES = {
  info:    { border: 'rgba(0,212,255,0.4)',  bg: 'rgba(0,212,255,0.08)',  icon: 'ℹ️' },
  success: { border: 'rgba(0,255,136,0.4)',  bg: 'rgba(0,255,136,0.08)',  icon: '✅' },
  warning: { border: 'rgba(255,184,0,0.4)',  bg: 'rgba(255,184,0,0.08)',  icon: '⚠️' },
  error:   { border: 'rgba(255,45,85,0.4)',  bg: 'rgba(255,45,85,0.08)',  icon: '🚨' },
};

export function ToastContainer({ toasts, removeToast }) {
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      {toasts.map(t => {
        const s = TYPE_STYLES[t.type] || TYPE_STYLES.info;
        return (
          <div key={t.id} style={{
            background: 'var(--bg-panel, #0d1424)',
            border: `1px solid ${s.border}`,
            borderLeft: `3px solid ${s.border}`,
            backgroundColor: s.bg,
            borderRadius: 7,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            minWidth: 260,
            maxWidth: 380,
            animation: 'slideIn 0.2s ease',
            backdropFilter: 'blur(8px)',
          }}>
            <span>{s.icon}</span>
            <span style={{ flex: 1, fontSize: 12, color: '#e2e8f0' }}>{t.message}</span>
            <button
              onClick={() => removeToast(t.id)}
              style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: 14, padding: 0 }}
            >×</button>
          </div>
        );
      })}
      <style>{`@keyframes slideIn { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:translateX(0); } }`}</style>
    </div>
  );
}
