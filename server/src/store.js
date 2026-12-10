import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeedData } from './seed.js';
import { evaluateWaterStatus, getAlertReason } from './thresholds.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const MAX_READINGS_PER_COOLER = 500;

class JsonStore {
  constructor() {
    this.data = null;
    this.init();
  }

  init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      this.data = createSeedData();
      this.save();
    } else {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      this.data = JSON.parse(raw);
    }
  }

  save() {
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, DB_PATH);
  }

  resetToSeed() {
    this.data = createSeedData();
    this.save();
    return this.getCoolers();
  }

  getCoolers() {
    return this.data.coolers.map((cooler) => {
      const latest = this.getLatestReading(cooler.id);
      const openAlert = this.data.alerts.find(
        (a) => a.coolerId === cooler.id && a.status === 'open'
      );
      return {
        ...cooler,
        tdsPpm: latest ? latest.tdsPpm : 0,
        turbidityNtu: latest ? latest.turbidityNtu : 0,
        status: latest ? latest.status : 'green',
        lastUpdatedAt: latest ? latest.recordedAt : cooler.lastServicedAt,
        activeAlertId: openAlert ? openAlert.id : null,
      };
    });
  }

  getCoolerById(id) {
    return this.getCoolers().find((c) => c.id === id) || null;
  }

  getLatestReading(coolerId) {
    for (let i = this.data.readings.length - 1; i >= 0; i--) {
      if (this.data.readings[i].coolerId === coolerId) {
        return this.data.readings[i];
      }
    }
    return null;
  }

  getCoolerHistory(coolerId, hours = 24) {
    const cooler = this.data.coolers.find((c) => c.id === coolerId);
    if (!cooler) return null;

    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    const readings = this.data.readings.filter(
      (r) => r.coolerId === coolerId && new Date(r.recordedAt).getTime() >= cutoff
    );

    return {
      cooler: this.getCoolerById(coolerId),
      readings,
    };
  }

  getAlerts() {
    return [...this.data.alerts].sort(
      (a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
    );
  }

  getMaintenanceLogs() {
    return [...(this.data.maintenanceLogs || [])].sort(
      (a, b) => new Date(b.performedAt) - new Date(a.performedAt)
    );
  }

  addReading({ coolerId, tdsPpm, turbidityNtu }) {
    const cooler = this.data.coolers.find((c) => c.id === coolerId);
    if (!cooler) {
      return { error: `Unknown coolerId: ${coolerId}`, statusCode: 404 };
    }

    const numericTds = Number(tdsPpm);
    const numericTurbidity = Number(turbidityNtu);

    if (!Number.isFinite(numericTds) || numericTds < 0 || !Number.isFinite(numericTurbidity) || numericTurbidity < 0) {
      return {
        error: 'tdsPpm and turbidityNtu must be non-negative finite numbers',
        statusCode: 400,
      };
    }

    const roundedTds = Math.round(numericTds * 10) / 10;
    const roundedTurbidity = Math.round(numericTurbidity * 100) / 100;
    const status = evaluateWaterStatus(roundedTds, roundedTurbidity);
    const nowIso = new Date().toISOString();

    const reading = {
      id: `rd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      coolerId,
      tdsPpm: roundedTds,
      turbidityNtu: roundedTurbidity,
      status,
      recordedAt: nowIso,
    };

    this.data.readings.push(reading);

    // Prune oldest readings per cooler if exceeding cap
    const coolerReadings = this.data.readings.filter((r) => r.coolerId === coolerId);
    if (coolerReadings.length > MAX_READINGS_PER_COOLER) {
      const toRemove = new Set(
        coolerReadings.slice(0, coolerReadings.length - MAX_READINGS_PER_COOLER).map((r) => r.id)
      );
      this.data.readings = this.data.readings.filter((r) => !toRemove.has(r.id));
    }

    let alert = null;
    const existingOpenAlert = this.data.alerts.find(
      (a) => a.coolerId === coolerId && a.status === 'open'
    );

    if (status === 'yellow' || status === 'red') {
      const message = getAlertReason(roundedTds, roundedTurbidity);
      if (existingOpenAlert) {
        existingOpenAlert.severity = status;
        existingOpenAlert.message = message;
        existingOpenAlert.tdsPpm = roundedTds;
        existingOpenAlert.turbidityNtu = roundedTurbidity;
        existingOpenAlert.updatedAt = nowIso;
        alert = existingOpenAlert;
      } else {
        alert = {
          id: `alt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          coolerId,
          coolerName: cooler.name,
          severity: status,
          status: 'open',
          recipient: 'Hostel Facility / Maintenance Admin',
          message,
          tdsPpm: roundedTds,
          turbidityNtu: roundedTurbidity,
          createdAt: nowIso,
          updatedAt: nowIso,
          resolvedAt: null,
          resolvedBy: null,
          resolutionNote: null,
        };
        this.data.alerts.push(alert);
      }
    }

    this.save();

    return {
      reading,
      cooler: this.getCoolerById(coolerId),
      alert,
    };
  }

  resolveAlert(alertId, note = 'Filter serviced and flushed') {
    const alert = this.data.alerts.find((a) => a.id === alertId);
    if (!alert) {
      return { error: `Alert not found: ${alertId}`, statusCode: 404 };
    }
    if (alert.status === 'resolved') {
      return { alert, cooler: this.getCoolerById(alert.coolerId) };
    }

    const nowIso = new Date().toISOString();
    alert.status = 'resolved';
    alert.resolvedAt = nowIso;
    alert.updatedAt = nowIso;
    alert.resolvedBy = 'Hostel Facility / Maintenance Admin';
    alert.resolutionNote = note;

    const cooler = this.data.coolers.find((c) => c.id === alert.coolerId);
    if (cooler) {
      cooler.lastServicedAt = nowIso;
    }

    this.data.maintenanceLogs = this.data.maintenanceLogs || [];
    const logEntry = {
      id: `log-${Date.now()}`,
      coolerId: alert.coolerId,
      coolerName: alert.coolerName,
      action: note,
      performedBy: 'Hostel Facility / Maintenance Admin',
      performedAt: nowIso,
      alertId: alert.id,
    };
    this.data.maintenanceLogs.push(logEntry);

    this.save();

    return {
      alert,
      cooler: this.getCoolerById(alert.coolerId),
      logEntry,
    };
  }
}

export const store = new JsonStore();
