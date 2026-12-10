import { STATUS_META } from '../utils/format.js';

export function StatusBadge({ status, compact = false }) {
  const meta = STATUS_META[status] || STATUS_META.green;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}
