import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import LiveTraffic from './pages/LiveTraffic';
import ThreatDetection from './pages/ThreatDetection';
import LogHistory from './pages/LogHistory';
import Settings from './pages/Settings';
import { ToastContainer } from './components/Toast';
import { useSocket } from './hooks/useSocket';
import { useToast } from './hooks/useToast';

export default function App() {
  const { connected, livePackets, liveAlerts, packetRate } = useSocket();
  const { toasts, addToast, removeToast } = useToast();

  // Notify on new high-severity alerts
  React.useEffect(() => {
    if (liveAlerts.length > 0) {
      const latest = liveAlerts[0];
      if (latest?.severity === 'high') {
        addToast(`🚨 ${latest.type?.replace(/_/g, ' ')} from ${latest.srcIp}`, 'error', 6000);
      }
    }
  }, [liveAlerts]);

  return (
    <div className="app-layout">
      <Sidebar connected={connected} packetRate={packetRate} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard liveAlerts={liveAlerts} packetRate={packetRate} addToast={addToast} />} />
          <Route path="/live" element={<LiveTraffic livePackets={livePackets} connected={connected} packetRate={packetRate} />} />
          <Route path="/threats" element={<ThreatDetection liveAlerts={liveAlerts} addToast={addToast} />} />
          <Route path="/logs" element={<LogHistory />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
