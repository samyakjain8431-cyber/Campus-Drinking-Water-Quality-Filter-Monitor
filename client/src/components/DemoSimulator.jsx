import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Cpu, Send, Sliders } from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';
import { evaluateLocalStatus } from '../utils/format.js';

const PRESETS = [
  {
    id: 'filtered',
    label: 'Filtered Water',
    tdsPpm: 110,
    turbidityNtu: 0.4,
    badge: 'Green',
    btnClass: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
  },
  {
    id: 'aging',
    label: 'Aging Filter',
    tdsPpm: 380,
    turbidityNtu: 2.2,
    badge: 'Yellow',
    btnClass: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
  },
  {
    id: 'spike',
    label: 'Contaminated / Tap Water Spike',
    tdsPpm: 640,
    turbidityNtu: 7.5,
    badge: 'Red',
    btnClass: 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100',
  },
];

export function DemoSimulator({ coolers, isOpen, onToggle, onSendReading, sending }) {
  const [selectedCoolerId, setSelectedCoolerId] = useState(coolers[0]?.id || 'cooler-a-gf');
  const [tdsPpm, setTdsPpm] = useState(110);
  const [turbidityNtu, setTurbidityNtu] = useState(0.4);
  const [lastFeedback, setLastFeedback] = useState(null);

  useEffect(() => {
    if (coolers.length > 0 && !coolers.some((c) => c.id === selectedCoolerId)) {
      setSelectedCoolerId(coolers[0].id);
    }
  }, [coolers, selectedCoolerId]);

  const predictedStatus = evaluateLocalStatus(tdsPpm, turbidityNtu);

  async function handlePreset(preset) {
    setTdsPpm(preset.tdsPpm);
    setTurbidityNtu(preset.turbidityNtu);
    const res = await onSendReading({
      coolerId: selectedCoolerId,
      tdsPpm: preset.tdsPpm,
      turbidityNtu: preset.turbidityNtu,
    });
    if (res) {
      setLastFeedback(`Sent ${preset.label} (${preset.tdsPpm} ppm, ${preset.turbidityNtu} NTU)`);
    }
  }

  async function handleManualSubmit(e) {
    e.preventDefault();
    const res = await onSendReading({
      coolerId: selectedCoolerId,
      tdsPpm: Number(tdsPpm),
      turbidityNtu: Number(turbidityNtu),
    });
    if (res) {
      setLastFeedback(`Sent custom reading (${tdsPpm} ppm, ${Number(turbidityNtu).toFixed(1)} NTU)`);
    }
  }

  return (
    <section
      aria-label="Live Demo Sensor Simulator"
      className="rounded-xl border border-sky-200 bg-white shadow-xs"
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-5 py-3.5 text-left transition hover:bg-slate-50/70"
      >
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">Live Demo / Sensor Simulator</span>
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800">
                Offline Demo Mode
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Simulate ESP32 POST /api/readings payloads with presets or manual sliders
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
          {isOpen ? 'Hide' : 'Open Simulator'}
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-slate-200 bg-slate-50/60 px-5 py-4">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Cooler Selector + Presets */}
            <div className="space-y-3 lg:col-span-5">
              <div>
                <label htmlFor="sim-cooler-select" className="block text-xs font-semibold text-slate-700">
                  Target Water Cooler
                </label>
                <select
                  id="sim-cooler-select"
                  value={selectedCoolerId}
                  onChange={(e) => setSelectedCoolerId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                >
                  {coolers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">One-Click Simulation Presets</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={sending}
                      onClick={() => handlePreset(preset)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${preset.btnClass}`}
                    >
                      {preset.label} ({preset.tdsPpm} ppm, {preset.turbidityNtu} NTU)
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Manual Sliders */}
            <form onSubmit={handleManualSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Sliders className="h-3.5 w-3.5 text-slate-500" />
                  Manual Sensor Override
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Predicted Status:</span>
                  <StatusBadge status={predictedStatus} compact />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="sim-tds" className="font-medium text-slate-700">
                      TDS (ppm)
                    </label>
                    <span className="font-bold tabular-nums text-slate-900">{tdsPpm} ppm</span>
                  </div>
                  <input
                    id="sim-tds"
                    type="range"
                    min="20"
                    max="900"
                    step="5"
                    value={tdsPpm}
                    onChange={(e) => setTdsPpm(Number(e.target.value))}
                    className="mt-1.5 w-full accent-sky-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>20</span>
                    <span>300 (Warn)</span>
                    <span>500 (Crit)</span>
                    <span>900</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="sim-turbidity" className="font-medium text-slate-700">
                      Turbidity (NTU)
                    </label>
                    <span className="font-bold tabular-nums text-slate-900">
                      {Number(turbidityNtu).toFixed(1)} NTU
                    </span>
                  </div>
                  <input
                    id="sim-turbidity"
                    type="range"
                    min="0"
                    max="10"
                    step="0.1"
                    value={turbidityNtu}
                    onChange={(e) => setTurbidityNtu(Number(e.target.value))}
                    className="mt-1.5 w-full accent-violet-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>0.0</span>
                    <span>1.0 (Warn)</span>
                    <span>5.0 (Crit)</span>
                    <span>10.0</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-slate-500">
                  {lastFeedback || 'Adjust sliders or click a preset to push live data.'}
                </span>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sending ? 'Sending...' : 'Send Reading'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
