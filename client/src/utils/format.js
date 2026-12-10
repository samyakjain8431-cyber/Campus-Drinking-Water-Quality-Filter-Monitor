export const STATUS_META = {
  green: {
    label: 'Safe',
    shortLabel: 'Safe',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
    borderAccent: 'border-t-emerald-500',
    ringClass: 'ring-emerald-500/20',
  },
  yellow: {
    label: 'Warning — Check Filter',
    shortLabel: 'Warning',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    borderAccent: 'border-t-amber-500',
    ringClass: 'ring-amber-500/20',
  },
  red: {
    label: 'Unsafe — Maintenance Required',
    shortLabel: 'Critical',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    dotClass: 'bg-red-600',
    borderAccent: 'border-t-red-600',
    ringClass: 'ring-red-500/20',
  },
};

export function evaluateLocalStatus(tdsPpm, turbidityNtu) {
  if (tdsPpm > 500 || turbidityNtu > 5.0) return 'red';
  if (tdsPpm > 300 || turbidityNtu > 1.0) return 'yellow';
  return 'green';
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '—';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatChartTime(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}
