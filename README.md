# Campus / Hostel Drinking Water Quality & Filter Monitor

A lightweight, local-first web application and REST API for monitoring drinking water coolers across campus/hostel blocks using **TDS (ppm)** and **Turbidity (NTU)** telemetry.

## Water Quality Thresholds (BIS IS 10500:2012 / WHO Aligned)

Status is computed automatically on every incoming reading using the worst-case metric:

| Status | TDS (ppm) | Turbidity (NTU) | Action |
| :--- | :--- | :--- | :--- |
| **Green (Safe)** | `<= 300` | `<= 1.0` | Normal operation |
| **Yellow (Warning)** | `301–500` | `1.1–5.0` | Check filter / schedule service |
| **Red (Unsafe)** | `> 500` | `> 5.0` | Maintenance required immediately |

## Project Structure

- `server/` — Node.js + Express API with zero-dependency JSON file persistence (`server/data/db.json`, auto-seeded with 24h history for 4 coolers)
- `client/` — React (Vite) + Tailwind CSS + Recharts + Lucide icons dashboard
- `firmware/` — ESP32 reference Arduino sketch (`firmware/esp32_water_monitor.ino`)

## Quick Start

### 1. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Run Backend & Frontend (Two Terminals)

**Terminal 1 — Backend API (`http://localhost:4000`):**
```bash
cd server
npm start
```

**Terminal 2 — Frontend UI (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:4000`.

## API Endpoints & Hardware Testing

- `GET /api/coolers` — List all coolers with latest readings and status
- `GET /api/coolers/:id/history?hours=24` — Historical readings for charts
- `GET /api/alerts` — Active alerts and maintenance service logs
- `POST /api/readings` — Ingest sensor reading, evaluate thresholds, and trigger alerts
- `POST /api/alerts/:id/resolve` — Mark filter serviced and resolve an alert
- `POST /api/demo/reset` — Reset database back to the initial 24-hour seeded state

### Sample `curl` Command to Test `POST /api/readings`

**PowerShell:**
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/readings `
  -ContentType "application/json" `
  -Body '{"coolerId":"cooler-a-gf","tdsPpm":640,"turbidityNtu":7.5}'
```

**bash / macOS / Linux:**
```bash
curl -X POST http://localhost:4000/api/readings \
  -H "Content-Type: application/json" \
  -d '{"coolerId":"cooler-a-gf","tdsPpm":640,"turbidityNtu":7.5}'
```
