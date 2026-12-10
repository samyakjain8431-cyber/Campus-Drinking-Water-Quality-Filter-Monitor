import { Activity, AlertTriangle, CheckCircle2, Droplets, ShieldAlert } from 'lucide-react';

export function KpiStrip({ coolers, openAlertsCount }) {
  const total = coolers.length;
  const safe = coolers.filter((c) => c.status === 'green').length;
  const warning = coolers.filter((c) => c.status === 'yellow').length;
  const critical = coolers.filter((c) => c.status === 'red').length;

  const cards = [
    {
      label: 'Coolers Monitored',
      value: total,
      icon: Droplets,
      iconClass: 'text-sky-600 bg-sky-50',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Safe (Green)',
      value: safe,
      icon: CheckCircle2,
      iconClass: 'text-emerald-600 bg-emerald-50',
      valueClass: 'text-emerald-700',
    },
    {
      label: 'Warning (Yellow)',
      value: warning,
      icon: AlertTriangle,
      iconClass: 'text-amber-600 bg-amber-50',
      valueClass: 'text-amber-700',
    },
    {
      label: 'Critical (Red)',
      value: critical,
      icon: ShieldAlert,
      iconClass: 'text-red-600 bg-red-50',
      valueClass: 'text-red-700',
    },
    {
      label: 'Active Alerts',
      value: openAlertsCount,
      icon: Activity,
      iconClass: openAlertsCount > 0 ? 'text-red-600 bg-red-50' : 'text-slate-600 bg-slate-100',
      valueClass: openAlertsCount > 0 ? 'text-red-700' : 'text-slate-900',
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className={`mt-1 text-2xl font-bold tabular-nums ${card.valueClass}`}>{card.value}</p>
            </div>
            <div className={`rounded-lg p-2.5 ${card.iconClass}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </section>
  );
}
