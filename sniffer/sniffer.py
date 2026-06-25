#!/usr/bin/env python3
"""
NetSentinel Packet Sniffer
Uses Scapy to capture live network packets and forward them to the Node backend.

Usage:
    sudo python3 sniffer.py                    # Capture on default interface
    sudo python3 sniffer.py --interface eth0   # Specific interface
    sudo python3 sniffer.py --filter "tcp"     # BPF filter
    sudo python3 sniffer.py --demo             # Demo mode (no capture, simulates packets)
"""

import argparse
import json
import logging
import os
import random
import time
from datetime import datetime
from threading import Thread
from queue import Queue

import requests

# Attempt to import Scapy — graceful fallback to demo mode if not available
try:
    from scapy.all import sniff, IP, TCP, UDP, ICMP, ARP, Raw
    SCAPY_AVAILABLE = True
except ImportError:
    SCAPY_AVAILABLE = False
    print("⚠️  Scapy not installed. Running in demo mode.")
    print("   Install with: pip install scapy")

# ─── Configuration ────────────────────────────────────────────────────────────
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:3001")
SNIFFER_KEY = os.getenv("SNIFFER_KEY", "sniffer-shared-secret-key")
BATCH_SIZE = 10          # Send packets in batches to reduce HTTP overhead
BATCH_INTERVAL = 0.5     # Seconds between batch sends

logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] %(levelname)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
log = logging.getLogger("netsentinel-sniffer")

# Thread-safe queue to buffer captured packets
packet_queue = Queue(maxsize=500)


# ─── Packet Parser ────────────────────────────────────────────────────────────
def parse_packet(pkt):
    """Extract relevant fields from a Scapy packet into a dict."""
    try:
        if not pkt.haslayer(IP):
            return None  # Skip non-IP packets

        ip = pkt[IP]
        data = {
            "srcIp": ip.src,
            "dstIp": ip.dst,
            "size": len(pkt),
            "ttl": ip.ttl,
            "protocol": "UNKNOWN",
            "srcPort": None,
            "dstPort": None,
            "flags": None,
            "timestamp": datetime.utcnow().isoformat(),
        }

        if pkt.haslayer(TCP):
            tcp = pkt[TCP]
            data["protocol"] = "TCP"
            data["srcPort"] = tcp.sport
            data["dstPort"] = tcp.dport
            # Convert TCP flags to readable string
            flag_map = {0x02: "SYN", 0x10: "ACK", 0x01: "FIN", 0x04: "RST",
                        0x08: "PSH", 0x12: "SYN-ACK", 0x11: "FIN-ACK"}
            data["flags"] = flag_map.get(tcp.flags, str(tcp.flags))

        elif pkt.haslayer(UDP):
            udp = pkt[UDP]
            data["protocol"] = "UDP"
            data["srcPort"] = udp.sport
            data["dstPort"] = udp.dport
            # DNS runs on UDP 53
            if udp.dport == 53 or udp.sport == 53:
                data["protocol"] = "DNS"

        elif pkt.haslayer(ICMP):
            data["protocol"] = "ICMP"

        elif pkt.haslayer(ARP):
            data["protocol"] = "ARP"

        return data

    except Exception as e:
        log.debug(f"Failed to parse packet: {e}")
        return None


def packet_callback(pkt):
    """Called by Scapy for each captured packet."""
    parsed = parse_packet(pkt)
    if parsed:
        try:
            packet_queue.put_nowait(parsed)
        except Exception:
            pass  # Drop if queue is full


# ─── Batch Sender ─────────────────────────────────────────────────────────────
def batch_sender():
    """Background thread: collects packets from queue and POSTs to backend."""
    session = requests.Session()
    session.headers.update({
        "Content-Type": "application/json",
        "x-sniffer-key": SNIFFER_KEY,
    })

    while True:
        batch = []
        try:
            # Collect up to BATCH_SIZE packets (non-blocking)
            while len(batch) < BATCH_SIZE and not packet_queue.empty():
                batch.append(packet_queue.get_nowait())
        except Exception:
            pass

        if batch:
            try:
                resp = session.post(
                    f"{BACKEND_URL}/api/packets/ingest",
                    data=json.dumps(batch),
                    timeout=5,
                )
                if resp.status_code == 201:
                    data = resp.json()
                    log.info(f"✅ Sent {data['received']} packets | Alerts: {data['alerts']}")
                else:
                    log.warning(f"Backend rejected batch: {resp.status_code} — {resp.text[:100]}")
            except requests.exceptions.ConnectionError:
                log.error("❌ Cannot connect to backend. Is it running?")
            except Exception as e:
                log.error(f"Batch send failed: {e}")

        time.sleep(BATCH_INTERVAL)


# ─── Demo Mode ────────────────────────────────────────────────────────────────
DEMO_IPS = [
    "192.168.1.1", "192.168.1.50", "10.0.0.2", "172.16.0.5",
    "203.0.113.10", "198.51.100.1", "192.0.2.1",
    # Simulated attacker IPs
    "45.33.32.156", "23.239.9.187", "104.236.179.241",
]
PROTOCOLS = ["TCP", "UDP", "ICMP", "DNS", "TCP", "TCP"]  # TCP weighted higher
PORTS = [80, 443, 22, 3306, 8080, 25, 53, 3389, 21, 8443, 9200, 27017]


def generate_demo_packet(attacker_mode=False):
    """Generate a realistic-looking fake packet for testing without root access."""
    src = random.choice(DEMO_IPS)
    dst = f"192.168.1.{random.randint(1, 254)}"
    protocol = random.choice(PROTOCOLS)
    dport = random.choice(PORTS)
    sport = random.randint(1024, 65535)
    size = random.randint(64, 1500)
    flags = random.choice(["SYN", "ACK", "SYN-ACK", "FIN", None])

    if attacker_mode:
        # Simulate port scan from one IP
        src = "45.33.32.156"
        dport = random.randint(1, 1024)
        size = random.randint(40, 60)
        flags = "SYN"
        protocol = "TCP"

    return {
        "srcIp": src,
        "dstIp": dst,
        "srcPort": sport,
        "dstPort": dport,
        "protocol": protocol,
        "size": size,
        "flags": flags,
        "ttl": random.randint(50, 128),
        "timestamp": datetime.utcnow().isoformat(),
    }


def demo_mode():
    """Simulate network traffic without requiring root or Scapy."""
    log.info("🎭 Running in DEMO MODE — simulating network traffic")
    packet_count = 0
    while True:
        # Every 100 packets, inject an attack pattern
        attacker = (packet_count % 100) > 90
        pkt = generate_demo_packet(attacker_mode=attacker)
        packet_queue.put(pkt)
        packet_count += 1
        time.sleep(random.uniform(0.3, 0.6))  # ~2–3 packets/sec

# ─── Main Entry Point ─────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="NetSentinel Packet Sniffer")
    parser.add_argument("--interface", "-i", default=None, help="Network interface to sniff")
    parser.add_argument("--filter", "-f", default="ip", help="BPF capture filter (default: ip)")
    parser.add_argument("--demo", action="store_true", help="Run in demo mode (no root needed)")
    parser.add_argument("--count", "-c", type=int, default=0, help="Packet count (0=infinite)")
    args = parser.parse_args()

    log.info("🛡️  NetSentinel Packet Sniffer starting...")
    log.info(f"📡 Backend: {BACKEND_URL}")

    # Start background batch sender thread
    sender_thread = Thread(target=batch_sender, daemon=True)
    sender_thread.start()
    log.info("📤 Batch sender started")

    # Decide capture mode
    if args.demo or not SCAPY_AVAILABLE:
        demo_mode()
    else:
        log.info(f"🔍 Starting live capture on interface: {args.interface or 'default'}")
        log.info(f"   BPF filter: {args.filter}")
        log.info("   Press Ctrl+C to stop\n")
        sniff(
            iface=args.interface,
            filter=args.filter,
            prn=packet_callback,
            store=False,
            count=args.count if args.count > 0 else 0,
        )


if __name__ == "__main__":
    main()
