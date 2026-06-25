#!/usr/bin/env python3
"""
NetSentinel Attack Simulator
Sends realistic attack traffic to the backend to test IDS detection.

Usage:
    python3 simulate_attack.py --type portscan
    python3 simulate_attack.py --type ddos
    python3 simulate_attack.py --type bruteforce
    python3 simulate_attack.py --type all
"""

import argparse
import json
import random
import sys
import time
from datetime import datetime

import requests

BACKEND_URL = "http://localhost:3001"
SNIFFER_KEY = "sniffer-shared-secret-key"

HEADERS = {
    "Content-Type": "application/json",
    "x-sniffer-key": SNIFFER_KEY,
}

ATTACKER_IP = "45.33.32.156"
VICTIM_IP = "192.168.1.100"


def send_packets(packets):
    try:
        r = requests.post(f"{BACKEND_URL}/api/packets/ingest", json=packets, headers=HEADERS, timeout=5)
        return r.json()
    except Exception as e:
        print(f"  ❌ Send failed: {e}")
        return None


def now():
    return datetime.utcnow().isoformat()


# ─── Attack Patterns ──────────────────────────────────────────────────────────

def simulate_port_scan():
    print("\n🔍 Simulating PORT SCAN attack...")
    packets = []
    for port in range(1, 101):  # Scan 100 ports
        packets.append({
            "srcIp": ATTACKER_IP,
            "dstIp": VICTIM_IP,
            "srcPort": random.randint(40000, 65000),
            "dstPort": port,
            "protocol": "TCP",
            "size": random.randint(40, 60),
            "flags": "SYN",
            "ttl": 64,
            "timestamp": now(),
        })
    result = send_packets(packets)
    print(f"  ✅ Sent {len(packets)} SYN packets across 100 ports")
    if result:
        print(f"  🚨 Alerts generated: {result.get('alerts', 0)}")


def simulate_ddos():
    print("\n💥 Simulating DDoS FLOOD attack...")
    packets = []
    for _ in range(200):  # 200 packets to same target
        packets.append({
            "srcIp": ATTACKER_IP,
            "dstIp": VICTIM_IP,
            "srcPort": random.randint(1024, 65535),
            "dstPort": 80,
            "protocol": "TCP",
            "size": random.randint(1400, 1500),
            "flags": "SYN",
            "ttl": 64,
            "timestamp": now(),
        })
    result = send_packets(packets)
    print(f"  ✅ Sent {len(packets)} flood packets to port 80")
    if result:
        print(f"  🚨 Alerts generated: {result.get('alerts', 0)}")


def simulate_brute_force():
    print("\n🔑 Simulating SSH BRUTE FORCE attack...")
    packets = []
    for _ in range(50):
        packets.append({
            "srcIp": ATTACKER_IP,
            "dstIp": VICTIM_IP,
            "srcPort": random.randint(40000, 65000),
            "dstPort": 22,  # SSH port
            "protocol": "TCP",
            "size": 60,
            "flags": "SYN",
            "ttl": 64,
            "timestamp": now(),
        })
    result = send_packets(packets)
    print(f"  ✅ Sent {len(packets)} SYN packets to port 22 (SSH)")
    if result:
        print(f"  🚨 Alerts generated: {result.get('alerts', 0)}")


def simulate_large_packet():
    print("\n📦 Simulating ABNORMAL PACKET SIZE...")
    packets = [{
        "srcIp": ATTACKER_IP,
        "dstIp": VICTIM_IP,
        "srcPort": 12345,
        "dstPort": 80,
        "protocol": "TCP",
        "size": 65535,  # Max packet size
        "flags": "PSH",
        "ttl": 64,
        "timestamp": now(),
    }]
    result = send_packets(packets)
    print(f"  ✅ Sent 1 oversized packet (65535 bytes)")
    if result:
        print(f"  🚨 Alerts generated: {result.get('alerts', 0)}")


def simulate_unknown_protocol():
    print("\n🔮 Simulating UNKNOWN PROTOCOL...")
    packets = [{
        "srcIp": ATTACKER_IP,
        "dstIp": VICTIM_IP,
        "srcPort": None,
        "dstPort": None,
        "protocol": "RAWSOCKET",
        "size": 200,
        "flags": None,
        "ttl": 64,
        "timestamp": now(),
    }]
    result = send_packets(packets)
    print(f"  ✅ Sent packet with unknown protocol 'RAWSOCKET'")
    if result:
        print(f"  🚨 Alerts generated: {result.get('alerts', 0)}")


# ─── Main ─────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="NetSentinel Attack Simulator")
    parser.add_argument(
        "--type", "-t",
        choices=["portscan", "ddos", "bruteforce", "largepkt", "protocol", "all"],
        default="all",
        help="Attack type to simulate",
    )
    parser.add_argument("--target", default=VICTIM_IP, help="Target IP address")
    args = parser.parse_args()

    print("=" * 50)
    print("🛡️  NetSentinel Attack Simulator")
    print(f"   Attacker: {ATTACKER_IP}")
    print(f"   Target:   {args.target}")
    print("=" * 50)

    simulations = {
        "portscan": simulate_port_scan,
        "ddos": simulate_ddos,
        "bruteforce": simulate_brute_force,
        "largepkt": simulate_large_packet,
        "protocol": simulate_unknown_protocol,
    }

    if args.type == "all":
        for fn in simulations.values():
            fn()
            time.sleep(1)
    else:
        simulations[args.type]()

    print("\n✅ Attack simulation complete. Check the dashboard for alerts!")


if __name__ == "__main__":
    main()
