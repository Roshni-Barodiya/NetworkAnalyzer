# 🛡️ NetSentinel — Network Traffic Analyzer

A production-ready, real-time network traffic analyzer with deep packet inspection, threat detection, and a modern cybersecurity dashboard.

```
Python Sniffer → Node.js Backend → MongoDB → WebSocket → React Dashboard
```

![Dark cybersecurity dashboard with live packet feeds, threat alerts, and traffic charts]

---

## 🏗️ Architecture

```
network-analyzer/
├── frontend/          # React dashboard (Vite + Recharts)
├── backend/           # Node.js + Express + Socket.io
├── sniffer/           # Python packet capture (Scapy)
├── database/          # MongoDB schemas & seed data
└── scripts/           # Attack simulator & utilities
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- Python 3.9+
- MongoDB 6+
- Root/Administrator access (for packet capture)

### 1. Clone & Install

```bash
git clone https://github.com/yourname/netsentinel.git
cd netsentinel
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env          # Edit with your MongoDB URI & JWT secret
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev                    # Runs on http://localhost:5173
```

### 4. Python Sniffer Setup

```bash
cd sniffer
pip install -r requirements.txt
sudo python3 sniffer.py        # Root required for raw socket access
```

> **Windows users**: Run Command Prompt as Administrator. Install Npcap from https://npcap.com

### 5. Database Setup

```bash
# MongoDB must be running
mongosh < database/schema.js   # Create collections & indexes
node database/seed.js          # (Optional) Load sample data
```

---

## 🔑 Environment Variables

```env
# backend/.env
MONGO_URI=mongodb://localhost:27017/netsentinel
JWT_SECRET=your-super-secret-key-change-this
PORT=3001
SNIFFER_KEY=sniffer-shared-secret-key
NODE_ENV=development
```

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/traffic` | Latest 100 packets |
| GET | `/api/alerts` | Active threat alerts |
| GET | `/api/stats` | Traffic analytics |
| GET | `/api/traffic/export` | Export logs as CSV |
| POST | `/api/packets/ingest` | Sniffer data ingestion |
| POST | `/api/auth/login` | JWT authentication |

---

## 🚨 Threat Detection Rules

| Threat | Logic | Severity |
|--------|-------|----------|
| Port Scan | Same IP → 10+ unique ports in 60s | High |
| DDoS | Same IP → 100+ packets in 10s | High |
| Brute Force | Same IP → 20+ SYN to port 22/3389 | High |
| Abnormal Packet | Packet size > 65000 bytes | Medium |
| Suspicious Protocol | Non-standard protocol numbers | Medium |
| Unusual Port | Traffic on ports < 1024 (non-standard) | Low |

---

## 🎯 Attack Simulation

```bash
cd scripts
python3 simulate_attack.py --type portscan --target 192.168.1.1
python3 simulate_attack.py --type ddos --target 192.168.1.1
python3 simulate_attack.py --type all     # Run all attack types
```

---

## 🔐 Security Considerations

- JWT tokens expire in 24h
- Rate limiting: 100 req/15min per IP
- Helmet.js for HTTP security headers
- Input validation on all endpoints
- Sniffer authentication via shared secret key
- MongoDB injection protection via Mongoose

---

## 📊 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Recharts, Socket.io-client |
| Backend | Node.js, Express, Socket.io, Mongoose |
| Sniffer | Python 3, Scapy, Requests |
| Database | MongoDB 6 |
| Auth | JWT, bcryptjs |
| Security | Helmet, express-rate-limit, cors |

---

## 🪪 License

MIT License — use freely, contribute back.
