import express from 'express';
import cors from 'cors';
import { store } from './store.js';
import { THRESHOLDS } from './thresholds.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'campus-water-monitor', timestamp: new Date().toISOString() });
});

app.get('/api/thresholds', (_req, res) => {
  res.json(THRESHOLDS);
});

app.get('/api/coolers', (_req, res) => {
  const coolers = store.getCoolers();
  res.json({ coolers });
});

app.get('/api/coolers/:id/history', (req, res) => {
  const hours = Number(req.query.hours) || 24;
  const result = store.getCoolerHistory(req.params.id, hours);
  if (!result) {
    return res.status(404).json({ error: `Cooler not found: ${req.params.id}` });
  }
  return res.json(result);
});

app.post('/api/readings', (req, res) => {
  const { coolerId, tdsPpm, turbidityNtu } = req.body || {};
  if (!coolerId || tdsPpm === undefined || turbidityNtu === undefined) {
    return res.status(400).json({
      error: 'Missing required fields: coolerId, tdsPpm, turbidityNtu',
    });
  }

  const result = store.addReading({ coolerId, tdsPpm, turbidityNtu });
  if (result.error) {
    return res.status(result.statusCode || 400).json({ error: result.error });
  }

  return res.status(201).json(result);
});

app.get('/api/alerts', (_req, res) => {
  res.json({
    alerts: store.getAlerts(),
    maintenanceLogs: store.getMaintenanceLogs(),
  });
});

app.post('/api/alerts/:id/resolve', (req, res) => {
  const note = req.body?.note || 'Filter serviced and sanitized';
  const result = store.resolveAlert(req.params.id, note);
  if (result.error) {
    return res.status(result.statusCode || 404).json({ error: result.error });
  }
  return res.json(result);
});

app.post('/api/demo/reset', (_req, res) => {
  const coolers = store.resetToSeed();
  res.json({ message: 'Database reset to initial 24-hour seed state', coolers });
});

app.listen(PORT, () => {
  console.log(`Water Monitor API listening on http://localhost:${PORT}`);
});
