import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, Droplets, MapPin, RefreshCw, X } from 'lucide-react';
import { fetchCoolerHistory } from '../api.js';
import { StatusBadge } from './StatusBadge.jsx';
import { formatChartTime, formatDateTime, formatShortDate } from '../utils/format.js';

export function CoolerDetailModal({ cooler, refreshKey, onClose }) {
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!cooler) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchCoolerHistory(cooler.id, 24)
      .then((data) => {
        if (cancelled) return;
        const formatted = (data.readings || []).map((r) => ({
          ...r,
          timeLabel: formatChartTime(r.recordedAt),
          fullTime: formatDateTime(r.recordedAt),
        }));
        setReadings(formatted);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cooler?.id, refreshKey]);

  if (!cooler) return null;

  const maxTds = Math.max(550, ...readings.map((r) => r.tdsPpm || 0));
  const maxTurb = Math.max(6, ...readings.map((r) => r.turbidityNtu || 0));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cooler-detail-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 id="cooler-detail-title" className="text-lg font-bold text-slate-900">
                {cooler.name}
              </h2>
              <StatusBadge status={cooler.status} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {cooler.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Last Filter Service: {formatShortDate(cooler.lastServicedAt)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Droplets className="h-3.5 w-3.5" />
                ID: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">{cooler.id}</code>
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close detail view"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current Reading Summary */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-500">Current TDS</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {cooler.tdsPpm} <span className="text-sm font-normal text-slate-500">ppm</span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Safe ≤ 300 · Warning 301–500 · Red &gt; 500</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-500">Current Turbidity</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {Number(cooler.turbidityNtu).toFixed(1)}{' '}
              <span className="text-sm font-normal text-slate-500">NTU</span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Safe ≤ 1.0 · Warning 1.1–5.0 · Red &gt; 5.0</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-xs font-medium text-slate-500">Last Telemetry Update</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{formatDateTime(cooler.lastUpdatedAt)}</p>
            <p className="mt-1 text-[11px] text-slate-500">Capacity: {cooler.capacityLph} L/hr</p>
          </div>
        </div>

        {/* Charts */}
        <div className="space-y-6 p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-slate-500">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Loading 24-hour sensor history...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
          ) : (
            <>
              {/* TDS Chart */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">24-Hour TDS Trend (ppm)</h3>
                    <p className="text-xs text-slate-500">Total Dissolved Solids — BIS IS 10500:2012</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
                      Warning (300 ppm)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0.5 w-4 border-t-2 border-dashed border-red-500" />
                      Unsafe (500 ppm)
                    </span>
                  </div>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={readings} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="timeLabel" tick={{ fontSize: 11, fill: '#64748b' }} minTickGap={24} />
                      <YAxis domain={[0, Math.ceil(maxTds / 50) * 50]} tick={{ fontSize: 11, fill: '#64748b' }} width={44} />
                      <Tooltip
                        formatter={(value) => [`${value} ppm`, 'TDS']}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime || ''}
                        contentStyle={{ borderRadius: '8px', borderColor: '#cbd5e1', fontSize: '12px' }}
                      />
                      <ReferenceLine y={300} stroke="#f59e0b" strokeDasharray="5 5" strokeWidth={1.5} />
                      <ReferenceLine y={500} stroke="#ef4444" strokeDasharray="5 5" strokeWidth={1.5} />
                      <Line
                        type="monotone"
                        dataKey="tdsPpm"
                        stroke="#0284c7"
                        strokeWidth={2.5}
                        dot={{ r: 2.5, fill: '#0284c7' }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Turbidity Chart */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">24-Hour Turbidity Trend (NTU)</h3>
                    <p className="text-xs text-slate-500">Nephelometric Turbidity Units — WHO / BIS Guideline</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
                      Warning (1.0 NTU)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0.5 w-4 border-t-2 border-dashed border-red-500" />
                      Unsafe (5.0 NTU)
                    </span>
                  </div>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={readings} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="timeLabel" tick={{ fontSize: 11, fill: '#64748b' }} minTickGap={24} />
                      <YAxis domain={[0, Math.ceil(maxTurb)]} tick={{ fontSize: 11, fill: '#64748b' }} width={44} />
                      <Tooltip
                        formatter={(value) => [`${Number(value).toFixed(2)} NTU`, 'Turbidity']}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime || ''}
                        contentStyle={{ borderRadius: '8px', borderColor: '#cbd5e1', fontSize: '12px' }}
                      />
                      <ReferenceLine y={1.0} stroke="#f59e0b" strokeDasharray="5 5" strokeWidth={1.5} />
                      <ReferenceLine y={5.0} stroke="#ef4444" strokeDasharray="5 5" strokeWidth={1.5} />
                      <Line
                        type="monotone"
                        dataKey="turbidityNtu"
                        stroke="#7c3aed"
                        strokeWidth={2.5}
                        dot={{ r: 2.5, fill: '#7c3aed' }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
