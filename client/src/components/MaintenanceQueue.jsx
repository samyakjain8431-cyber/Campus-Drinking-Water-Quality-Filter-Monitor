import { useState } from 'react';
import { BellRing, CheckCircle2, ClipboardList, UserCheck, Wrench } from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';
import { formatDateTime, formatRelativeTime } from '../utils/format.js';

export function MaintenanceQueue({ alerts, maintenanceLogs, onResolveAlert, resolvingId }) {
  const [tab, setTab] = useState('open');

  const openAlerts = alerts.filter((a) => a.status === 'open');
  const resolvedAlerts = alerts.filter((a) => a.status === 'resolved');

  return (
    <section aria-label="Maintenance Alert Queue" className="rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
            <BellRing className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Maintenance Alert Queue</h2>
            <p className="text-xs text-slate-500">
              Dispatched to <span className="font-medium text-slate-700">Hostel Facility / Maintenance Admin</span>
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab('open')}
            className={`rounded-md px-3 py-1.5 transition ${
              tab === 'open' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Active Alerts ({openAlerts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`rounded-md px-3 py-1.5 transition ${
              tab === 'history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Service Log ({Math.max(resolvedAlerts.length, maintenanceLogs.length)})
          </button>
        </div>
      </div>

      {tab === 'open' ? (
        <div className="divide-y divide-slate-100">
          {openAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500" />
              <p className="mt-2 text-sm font-medium text-slate-900">All coolers are operating within safe limits</p>
              <p className="text-xs text-slate-500">No pending maintenance alerts for Hostel Facility Admin.</p>
            </div>
          ) : (
            openAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={alert.severity} compact />
                    <span className="text-sm font-semibold text-slate-900">{alert.coolerName}</span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-500">Updated {formatRelativeTime(alert.updatedAt || alert.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-700">{alert.message}</p>
                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                    To: {alert.recipient} · Latest: {alert.tdsPpm} ppm, {Number(alert.turbidityNtu).toFixed(1)} NTU
                  </p>
                </div>

                <button
                  type="button"
                  disabled={resolvingId === alert.id}
                  onClick={() => onResolveAlert(alert.id)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  {resolvingId === alert.id ? 'Logging Service...' : 'Mark Filter Serviced'}
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {maintenanceLogs.length === 0 && resolvedAlerts.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">No maintenance actions logged yet.</div>
          ) : (
            (maintenanceLogs.length > 0 ? maintenanceLogs : resolvedAlerts).map((entry) => (
              <div key={entry.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                <div className="flex items-start gap-3">
                  <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{entry.coolerName}</p>
                    <p className="text-xs text-slate-600">{entry.action || entry.resolutionNote}</p>
                  </div>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <p>{formatDateTime(entry.performedAt || entry.resolvedAt)}</p>
                  <p className="text-[11px] text-slate-400">{entry.performedBy || entry.resolvedBy}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
