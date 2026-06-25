/**
 * useSocket — manages Socket.io connection and real-time packet/alert events
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
const MAX_LIVE_PACKETS = 200;
const MAX_LIVE_ALERTS = 100;

export function useSocket() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [livePackets, setLivePackets] = useState([]);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [packetRate, setPacketRate] = useState(0);
  const rateCounterRef = useRef(0);

  useEffect(() => {
    const socket = io(BACKEND_URL, {
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('subscribe:traffic');
      socket.emit('subscribe:alerts');
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('new:packet', (packet) => {
      rateCounterRef.current++;
      setLivePackets(prev => {
        const next = [{ ...packet, _new: true }, ...prev];
        return next.slice(0, MAX_LIVE_PACKETS);
      });
    });

    socket.on('new:alert', (alert) => {
      setLiveAlerts(prev => {
        const next = [{ ...alert, _new: true }, ...prev];
        return next.slice(0, MAX_LIVE_ALERTS);
      });
    });

    // Calculate packets/sec every second
    const rateInterval = setInterval(() => {
      setPacketRate(rateCounterRef.current);
      rateCounterRef.current = 0;
    }, 1000);

    return () => {
      socket.disconnect();
      clearInterval(rateInterval);
    };
  }, []);

  return { connected, livePackets, liveAlerts, packetRate };
}
