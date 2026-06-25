# 🛡️ NetSentinel — Complete Setup Guide

This guide walks you through running NetSentinel on your local machine,
from installing prerequisites to seeing live packets in your dashboard.

---

## 📋 Prerequisites

You need these installed before starting:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18 or higher | https://nodejs.org |
| Python | 3.9 or higher | https://python.org |
| MongoDB | 6 or higher | https://www.mongodb.com/try/download/community |
| npm | Comes with Node.js | — |

### Quick check — run these in your terminal:
```
node --version       # Should show v18.x.x or higher
python3 --version    # Should show 3.9.x or higher
mongod --version     # Should show db version v6.x.x
```

---

## ⚡ OPTION A — One-Click Start (Easiest)

### Windows
```
Double-click: start-windows.bat
```
That's it. It installs everything and opens your browser automatically.

### macOS / Linux
```bash
chmod +x start-mac-linux.sh
./start-mac-linux.sh
```

> ⚠️ Make sure MongoDB is running first (see MongoDB section below).

---

## 🔧 OPTION B — Manual Start (Step by Step)

### Step 1 — Start MongoDB

**macOS (Homebrew):**
```bash
brew services start mongodb-community
```

**Linux (systemd):**
```bash
sudo systemctl start mongod
sudo systemctl enable mongod   # auto-start on boot
```

**Windows:**
MongoDB runs as a Windows Service. Start it from Services panel,
or run:
```
net start MongoDB
```

**Verify MongoDB is running:**
```bash
mongosh --eval "db.adminCommand('ping')"
# Should print: { ok: 1 }
```

---

### Step 2 — Set Up the Backend

```bash
cd backend
npm install
```

The `.env` file is already configured with defaults. If you want to change
anything (like the MongoDB URI or JWT secret), edit `backend/.env`:

```env
MONGO_URI=mongodb://localhost:27017/netsentinel
JWT_SECRET=netsentinel-super-secret-jwt-key-change-in-production
PORT=3001
SNIFFER_KEY=sniffer-shared-secret-key
NODE_ENV=development
```

Start the backend:
```bash
npm run dev
```

You should see:
```
✅ MongoDB connected
🚀 NetSentinel backend running on port 3001
```

---

### Step 3 — Set Up the Frontend

Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```

You should see:
```
  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

Open http://localhost:5173 in your browser.

---

### Step 4 — Load Sample Data (Optional but Recommended)

This seeds MongoDB with 500 realistic packets and 6 sample alerts
so the dashboard has something to show immediately:

```bash
# From the project root
node database/seed.js
```

---

### Step 5 — Start the Packet Sniffer

Open another new terminal:

**Demo mode (no root, works everywhere — recommended for first run):**
```bash
cd sniffer
pip3 install -r requirements.txt
python3 sniffer.py --demo
```

**Live capture mode (requires root/admin, captures real traffic):**
```bash
# macOS / Linux:
sudo python3 sniffer.py

# Windows (run as Administrator):
python sniffer.py

# Specific interface:
sudo python3 sniffer.py --interface eth0

# With BPF filter:
sudo python3 sniffer.py --filter "tcp port 80"
```

You should see:
```
🛡️  NetSentinel Packet Sniffer starting...
📡 Backend: http://localhost:3001
🎭 Running in DEMO MODE — simulating network traffic
✅ Sent 10 packets | Alerts: 0
```

---

### Step 6 — Simulate Attacks (Bonus)

In a separate terminal, trigger IDS alerts to see the threat detection in action:

```bash
cd scripts

# Run all attack simulations:
python3 simulate_attack.py --type all

# Individual attacks:
python3 simulate_attack.py --type portscan
python3 simulate_attack.py --type ddos
python3 simulate_attack.py --type bruteforce
```

Watch the dashboard — alerts should appear in real time!

---

## 🌐 Accessing the Application

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:5173 |
| Backend API | http://localhost:3001 |
| Health Check | http://localhost:3001/health |

### Dashboard Pages:
- **/** — Main dashboard with stats and charts
- **/live** — Real-time packet feed (WebSocket)
- **/threats** — IDS alerts and threat panel
- **/logs** — Full packet log history with filters
- **/settings** — Configuration page

---

## 🔑 Login (JWT Auth)

The dashboard currently bypasses login for development ease.
To test the auth endpoint:

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"netsentinel123"}'
```

---

## 🚨 Troubleshooting

### "MongoDB connection failed"
→ Start MongoDB first. See Step 1.
→ Check if port 27017 is free: `lsof -i :27017`

### "Cannot connect to backend" in the frontend
→ Make sure backend is running on port 3001.
→ Check `frontend/.env` has `VITE_BACKEND_URL=http://localhost:3001`

### "WebSocket disconnected" in the dashboard
→ This is normal if the backend isn't running yet.
→ It reconnects automatically once the backend starts.

### Python sniffer: "Permission denied" / "Operation not permitted"
→ Live capture needs root: `sudo python3 sniffer.py`
→ Or use demo mode: `python3 sniffer.py --demo`

### Windows: Scapy not working
→ Install Npcap from https://npcap.com (required for Windows raw sockets)
→ Restart your terminal after installing

### Port already in use
```bash
# Kill port 3001:
lsof -ti:3001 | xargs kill -9

# Kill port 5173:
lsof -ti:5173 | xargs kill -9
```

### "npm install" fails with node-gyp errors
→ Make sure Node.js 18+ is installed: `node --version`
→ Try: `npm install --legacy-peer-deps`

---

## 📁 Project Structure

```
netsentinel/
├── 📂 backend/                   Node.js + Express API
│   ├── server.js                 Main server entry point
│   ├── .env                      Environment config (edit this)
│   ├── models/index.js           MongoDB schemas (TrafficLog, Alert)
│   ├── routes/
│   │   ├── traffic.js            GET /api/traffic + CSV export
│   │   ├── alerts.js             GET /api/alerts, PATCH resolve
│   │   ├── stats.js              GET /api/stats (aggregations)
│   │   ├── packetIngest.js       POST /api/packets/ingest
│   │   └── auth.js               POST /api/auth/login (JWT)
│   └── utils/
│       ├── threatDetector.js     IDS engine (port scan, DDoS, etc.)
│       ├── geoip.js              IP geolocation enrichment
│       └── logger.js             Winston logger
│
├── 📂 frontend/                  React dashboard
│   ├── src/
│   │   ├── App.jsx               Router + toast notifications
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx     Main overview + charts
│   │   │   ├── LiveTraffic.jsx   Real-time packet feed
│   │   │   ├── ThreatDetection.jsx  IDS alerts
│   │   │   ├── LogHistory.jsx    Searchable log archive
│   │   │   └── Settings.jsx      Config page
│   │   ├── components/
│   │   │   ├── Sidebar.jsx       Navigation
│   │   │   ├── TrafficTable.jsx  Filterable packet table
│   │   │   ├── AlertsPanel.jsx   Alert cards
│   │   │   ├── Badges.jsx        Protocol/severity badges
│   │   │   └── Toast.jsx         Notification toasts
│   │   ├── hooks/
│   │   │   ├── useSocket.js      WebSocket connection manager
│   │   │   └── useToast.js       Toast state management
│   │   └── utils/api.js          API fetch wrapper
│   └── styles/globals.css        Dark cyberpunk theme
│
├── 📂 sniffer/                   Python packet capture
│   ├── sniffer.py                Scapy capture + batch sender
│   └── requirements.txt
│
├── 📂 database/                  MongoDB setup
│   ├── schema.js                 Collection schemas + indexes
│   └── seed.js                   Sample data generator
│
├── 📂 scripts/                   Utilities
│   └── simulate_attack.py        IDS testing (port scan, DDoS...)
│
├── start-windows.bat             One-click start (Windows)
├── start-mac-linux.sh            One-click start (macOS/Linux)
└── README.md
```

---

## 🚀 Extra Features Added

1. **GeoIP Enrichment** — Packets show country and ISP (via ip-api.com, no key needed)
2. **Toast Notifications** — Real-time popup alerts for high-severity threats
3. **Settings Page** — Configure backend URL, sniffer key, display preferences
4. **One-click startup scripts** — `start-windows.bat` and `start-mac-linux.sh`
5. **Auto browser open** — Scripts open the dashboard automatically
6. **Alert resolution** — Mark alerts as resolved from the Threats page
7. **CSV export** — Download all traffic logs as a spreadsheet
8. **Attack simulator** — `simulate_attack.py` triggers IDS for all threat types
9. **TTL indexes** — Logs auto-expire after 7 days, alerts after 30 days
10. **Packet rate counter** — Live packets/second shown in sidebar

---

## 🔐 Production Hardening Checklist

Before deploying to a real server:

- [ ] Change `JWT_SECRET` in `backend/.env` to a long random string
- [ ] Change `SNIFFER_KEY` to something secret
- [ ] Set `NODE_ENV=production` in `.env`
- [ ] Restrict CORS origins in `server.js`
- [ ] Add HTTPS (use nginx + certbot)
- [ ] Set up MongoDB authentication
- [ ] Use a process manager like PM2: `pm2 start backend/server.js`
