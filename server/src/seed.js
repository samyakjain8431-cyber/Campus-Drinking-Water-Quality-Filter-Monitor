import { evaluateWaterStatus, getAlertReason } from './thresholds.js';

const HOURS_24 = 24 * 60 * 60 * 1000;
const STEP_MS = 60 * 60 * 1000; // 1 reading per hour for 24h

function daysAgoIso(days, nowMs) {
  return new Date(nowMs - days * HOURS_24).toISOString();
}

function round1(val) {
  return Math.round(val * 10) / 10;
}

export function createSeedData(nowMs = Date.now()) {
  const coolers = [
    {
      id: 'cooler-a-gf',
      name: 'Hostel Block A – Ground Floor',
      location: 'Block A, Ground Lobby',
      capacityLph: 60,
      lastServicedAt: daysAgoIso(12, nowMs),
    },
    {
      id: 'cooler-a-2f',
      name: 'Hostel Block A – 2nd Floor',
      location: 'Block A, 2nd Floor Corridor',
      capacityLph: 40,
      lastServicedAt: daysAgoIso(46, nowMs),
    },
    {
      id: 'cooler-b-gf',
      name: 'Hostel Block B – Ground Floor',
      location: 'Block B, Ground Lobby',
      capacityLph: 60,
      lastServicedAt: daysAgoIso(8, nowMs),
    },
    {
      id: 'cooler-mess',
      name: 'Mess Hall Cooler',
      location: 'Central Dining Hall',
      capacityLph: 120,
      lastServicedAt: daysAgoIso(62, nowMs),
    },
  ];

  const profiles = {
    'cooler-a-gf': (i) => ({
      tdsPpm: Math.round(112 + Math.sin(i * 0.6) * 14 + (i % 3) * 3),
      turbidityNtu: round1(0.35 + Math.abs(Math.cos(i * 0.5)) * 0.25),
    }),
    'cooler-a-2f': (i) => ({
      // Gradually drifts into Yellow over the last 8 hours
      tdsPpm: Math.round(i < 16 ? 245 + i * 4 : 335 + (i - 16) * 7),
      turbidityNtu: round1(i < 16 ? 0.8 + (i % 4) * 0.08 : 1.3 + (i - 16) * 0.1),
    }),
    'cooler-b-gf': (i) => ({
      tdsPpm: Math.round(138 + Math.cos(i * 0.45) * 16),
      turbidityNtu: round1(0.45 + Math.abs(Math.sin(i * 0.4)) * 0.25),
    }),
    'cooler-mess': (i) => ({
      // Spikes into Red in the last 4 hours
      tdsPpm: Math.round(i < 18 ? 275 + i * 5 : i < 21 ? 420 + (i - 18) * 30 : 575 + (i - 21) * 22),
      turbidityNtu: round1(i < 18 ? 0.9 + (i % 3) * 0.15 : i < 21 ? 2.8 + (i - 18) * 0.7 : 5.6 + (i - 21) * 0.4),
    }),
  };

  const readings = [];
  let readingSeq = 1;

  for (const cooler of coolers) {
    const gen = profiles[cooler.id];
    for (let i = 0; i <= 24; i++) {
      const ts = new Date(nowMs - (24 - i) * STEP_MS).toISOString();
      const { tdsPpm, turbidityNtu } = gen(i);
      const status = evaluateWaterStatus(tdsPpm, turbidityNtu);
      readings.push({
        id: `rd-${readingSeq++}`,
        coolerId: cooler.id,
        tdsPpm,
        turbidityNtu,
        status,
        recordedAt: ts,
      });
    }
  }

  // Generate active alerts for coolers currently in yellow/red
  const alerts = [];
  let alertSeq = 1;

  for (const cooler of coolers) {
    const coolerReadings = readings.filter((r) => r.coolerId === cooler.id);
    const latest = coolerReadings[coolerReadings.length - 1];
    if (latest.status === 'yellow' || latest.status === 'red') {
      alerts.push({
        id: `alt-${alertSeq++}`,
        coolerId: cooler.id,
        coolerName: cooler.name,
        severity: latest.status,
        status: 'open',
        recipient: 'Hostel Facility / Maintenance Admin',
        message: getAlertReason(latest.tdsPpm, latest.turbidityNtu),
        tdsPpm: latest.tdsPpm,
        turbidityNtu: latest.turbidityNtu,
        createdAt: latest.recordedAt,
        updatedAt: latest.recordedAt,
        resolvedAt: null,
        resolvedBy: null,
        resolutionNote: null,
      });
    }
  }

  // Also include one historical resolved maintenance log for realism
  alerts.push({
    id: `alt-${alertSeq++}`,
    coolerId: 'cooler-b-gf',
    coolerName: 'Hostel Block B – Ground Floor',
    severity: 'yellow',
    status: 'resolved',
    recipient: 'Hostel Facility / Maintenance Admin',
    message: 'Elevated TDS (348 ppm > 300 ppm) · Elevated Turbidity (1.4 NTU > 1.0 NTU)',
    tdsPpm: 348,
    turbidityNtu: 1.4,
    createdAt: daysAgoIso(8, nowMs),
    updatedAt: daysAgoIso(8, nowMs),
    resolvedAt: daysAgoIso(8, nowMs),
    resolvedBy: 'Hostel Facility / Maintenance Admin',
    resolutionNote: 'Replaced sediment & RO pre-filter cartridge',
  });

  return {
    coolers,
    readings,
    alerts,
    maintenanceLogs: [
      {
        id: 'log-1',
        coolerId: 'cooler-b-gf',
        coolerName: 'Hostel Block B – Ground Floor',
        action: 'Filter Serviced & Cartridge Replaced',
        performedBy: 'Hostel Facility / Maintenance Admin',
        performedAt: daysAgoIso(8, nowMs),
        alertId: `alt-${alertSeq - 1}`,
      },
    ],
  };
}
