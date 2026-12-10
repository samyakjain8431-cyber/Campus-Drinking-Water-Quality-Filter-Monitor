import { ArrowUpRight, Clock, MapPin, Wrench } from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';
import { STATUS_META, formatRelativeTime, formatShortDate } from '../utils/format.js';

export function CoolerGrid({ coolers, selectedCoolerId, onSelectCooler }) {
  return (
    <section aria-label="Cooler Status Grid">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Hostel Cooler Fleet</h2>
          <p className="text-xs text-slate-500">Click any cooler card to inspect 24-hour TDS &amp; turbidity trends</p>
        </div>
        <div className="hidden items-center gap-3 text-xs text-slate-500 sm:flex">
          <span>Safe: TDS ≤ 300 ppm &amp; Turbidity ≤ 1.0 NTU</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {coolers.map((cooler) => {
          const meta = STATUS_META[cooler.status] || STATUS_META.green;
          const isSelected = selectedCoolerId === cooler.id;
          const tdsHigh = cooler.tdsPpm > 500 ? 'text-red-700' : cooler.tdsPpm > 300 ? 'text-amber-700' : 'text-slate-900';
          const turbHigh = cooler.turbidityNtu > 5.0 ? 'text-red-700' : cooler.turbidityNtu > 1.0 ? 'text-amber-700' : 'text-slate-900';

          return (
            <button
              key={cooler.id}
              type="button"
              onClick={() => onSelectCooler(cooler)}
              className={`group flex flex-col justify-between rounded-xl border border-t-4 bg-white p-4 text-left shadow-xs transition hover:border-slate-300 hover:shadow-md ${meta.borderAccent} ${
                isSelected ? 'border-slate-400 ring-2 ring-sky-500/30' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 group-hover:text-sky-700">
                      {cooler.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {cooler.location}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-sky-600" />
                </div>

                <div className="mt-3">
                  <StatusBadge status={cooler.status} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
                  <div>
                    <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      TDS
                    </span>
                    <span className={`mt-0.5 block text-xl font-bold tabular-nums ${tdsHigh}`}>
                      {cooler.tdsPpm}
                      <span className="ml-1 text-xs font-normal text-slate-500">ppm</span>
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      Turbidity
                    </span>
                    <span className={`mt-0.5 block text-xl font-bold tabular-nums ${turbHigh}`}>
                      {Number(cooler.turbidityNtu).toFixed(1)}
                      <span className="ml-1 text-xs font-normal text-slate-500">NTU</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1" title="Last reading received">
                  <Clock className="h-3.5 w-3.5" />
                  {formatRelativeTime(cooler.lastUpdatedAt)}
                </span>
                <span className="inline-flex items-center gap-1" title="Last filter service date">
                  <Wrench className="h-3.5 w-3.5" />
                  Serviced {formatShortDate(cooler.lastServicedAt)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
