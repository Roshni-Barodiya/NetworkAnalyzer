#!/usr/bin/env bash
# NetSentinel - One-click startup script for macOS / Linux

set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo -e "${CYAN}  ====================================================${NC}"
echo -e "${CYAN}    🛡️  NetSentinel - Network Traffic Analyzer${NC}"
echo -e "${CYAN}  ====================================================${NC}"
echo ""

# Dependency checks
command -v node >/dev/null 2>&1 || { echo -e "${RED}[ERROR] Node.js not found. Install from https://nodejs.org${NC}"; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo -e "${RED}[ERROR] Python 3 not found.${NC}"; exit 1; }
command -v mongod >/dev/null 2>&1 || echo -e "${YELLOW}[WARN]  MongoDB not found in PATH. Make sure it's running separately.${NC}"

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Install dependencies if needed
if [ ! -d "backend/node_modules" ]; then
    echo -e "${CYAN}[1/3] Installing backend dependencies...${NC}"
    (cd backend && npm install --silent)
fi

if [ ! -d "frontend/node_modules" ]; then
    echo -e "${CYAN}[2/3] Installing frontend dependencies...${NC}"
    (cd frontend && npm install --silent)
fi

echo -e "${CYAN}[3/3] Installing Python dependencies...${NC}"
(cd sniffer && pip3 install -r requirements.txt -q 2>/dev/null || pip install -r requirements.txt -q 2>/dev/null || true)

# Kill any existing instances on our ports
lsof -ti:3001 | xargs kill -9 2>/dev/null || true
lsof -ti:5173 | xargs kill -9 2>/dev/null || true

echo ""
echo -e "${GREEN}Starting services...${NC}"
echo ""

# Start backend
(cd backend && node server.js) &
BACKEND_PID=$!
echo -e "  ${GREEN}✓${NC} Backend started (PID $BACKEND_PID) → http://localhost:3001"

sleep 2

# Start frontend
(cd frontend && npm run dev) &
FRONTEND_PID=$!
echo -e "  ${GREEN}✓${NC} Frontend started (PID $FRONTEND_PID) → http://localhost:5173"

sleep 1

# Start sniffer in demo mode
(cd sniffer && python3 sniffer.py --demo) &
SNIFFER_PID=$!
echo -e "  ${GREEN}✓${NC} Sniffer started in demo mode (PID $SNIFFER_PID)"

echo ""
echo -e "${CYAN}  ====================================================${NC}"
echo -e "${CYAN}    Dashboard: ${GREEN}http://localhost:5173${NC}"
echo -e "${CYAN}    Backend:   ${GREEN}http://localhost:3001${NC}"
echo -e "${CYAN}  ====================================================${NC}"
echo ""
echo -e "${YELLOW}  Press Ctrl+C to stop all services${NC}"
echo ""

# Open browser (works on macOS and most Linux)
sleep 2
if command -v open >/dev/null 2>&1; then
    open http://localhost:5173
elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open http://localhost:5173 2>/dev/null &
fi

# Cleanup on exit
cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping all services...${NC}"
    kill $BACKEND_PID $FRONTEND_PID $SNIFFER_PID 2>/dev/null || true
    echo -e "${GREEN}Done.${NC}"
}
trap cleanup EXIT INT TERM

# Keep script running
wait
