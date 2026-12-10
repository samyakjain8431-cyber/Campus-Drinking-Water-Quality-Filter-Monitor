import { useCallback, useEffect, useState } from 'react';
import { Droplets, RefreshCw, RotateCcw } from 'lucide-react';
import {
  fetchAlerts,
  fetchCoolers,
  postReading,
  resetDemoData,
  resolveAlert,
} from './api.js';
import { KpiStrip } from './components/KpiStrip.jsx';
import { CoolerGrid } from './components/CoolerGrid.jsx';
import { CoolerDetailModal } from './components/CoolerDetailModal.jsx';
import { MaintenanceQueue } from './components/MaintenanceQueue.jsx';
import { DemoSimulator } from './components/DemoSimulator.jsx';

export function App() {
  const [coolers, setCoolers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [selectedCoolerId, setSelectedCoolerId] = useState(null);
  const [simulatorOpen, setSimulatorOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);
  const [error, setError] = useState(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    try {
      const [coolerRes, alertRes] = await Promise.all([fetchCoolers(), fetchAlerts()]);
      setCoolers(coolerRes.coolers || []);
      setAlerts(alertRes.alerts || []);
      setMaintenanceLogs(alertRes.maintenanceLogs || []);
      setError(null);
    } catch (err) {
      setError(err.message || 'Unable to connect to Water Monitor API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(loadDashboard, 10000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  async function handleSendReading(payload) {
    setSending(true);
    try {
      const result = await postReading(payload);
      await loadDashboard();
      setHistoryRefreshKey((k) => k + 1);
      return result;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setSending(false);
    }
  }

  async function handleResolveAlert(alertId) {
    setResolvingId(alertId);
    try {
      await resolveAlert(alertId, 'Filter serviced, flushed & verified by maintenance');
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setResolvingId(null);
    }
  }

  async function handleResetDemo() {
    setLoading(true);
    try {
      await resetDemoData();
      await loadDashboard();
      setHistoryRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  const openAlertsCount = alerts.filter((a) => a.status === 'open').length;
  const selectedCooler = coolers.find((c) => c.id === selectedCoolerId) || null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Campus Drinking Water Quality &amp; Filter Monitor
                </h1>
                <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  BIS IS 10500:2012 / WHO
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Real-time hostel cooler telemetry · TDS (ppm) &amp; Turbidity (NTU)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              title="Reset database to initial 24-hour seeded state"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Seed
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <strong>Connection / API Notice:</strong> {error}
          </div>
        )}

        <DemoSimulator
          coolers={coolers}
          isOpen={simulatorOpen}
          onToggle={() => setSimulatorOpen((o) => !o)}
          onSendReading={handleSendReading}
          sending={sending}
        />

        {loading && coolers.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading hostel cooler telemetry...
          </div>
        ) : (
          <>
            <KpiStrip coolers={coolers} openAlertsCount={openAlertsCount} />

            <CoolerGrid
              coolers={coolers}
              selectedCoolerId={selectedCoolerId}
              onSelectCooler={(cooler) => setSelectedCoolerId(cooler.id)}
            />

            <MaintenanceQueue
              alerts={alerts}
              maintenanceLogs={maintenanceLogs}
              onResolveAlert={handleResolveAlert}
              resolvingId={resolvingId}
            />
          </>
        )}
      </main>

      {selectedCooler && (
        <CoolerDetailModal
          cooler={selectedCooler}
          refreshKey={historyRefreshKey}
          onClose={() => setSelectedCoolerId(null)}
        />
      )}
    </div>
  );
}

export default App;
