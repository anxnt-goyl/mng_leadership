interface BarDatum {
  label: string;
  value: number; // 0..100
  meta?: string;
  accent?: 'blue' | 'orange' | 'ok' | 'err';
}

export function HorizontalBarChart({
  title,
  eyebrow,
  data,
  emptyMessage = 'Attempt questions to populate this chart.',
}: {
  title: string;
  eyebrow: string;
  data: BarDatum[];
  emptyMessage?: string;
}) {
  const colorMap = {
    blue: 'bg-[var(--blue)]',
    orange: 'bg-[var(--orange)]',
    ok: 'bg-[var(--ok)]',
    err: 'bg-[var(--err)]',
  };

  return (
    <div className="rv-panel p-5 sm:p-6">
      <span className="rv-eyebrow">{eyebrow}</span>
      <h3 className="text-xl font-extrabold text-[var(--ink)] mt-1 mb-5">{title}</h3>

      {data.length === 0 ? (
        <p className="text-sm text-[var(--mute)]">{emptyMessage}</p>
      ) : (
        <div className="space-y-4">
          {data.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-bold text-[var(--ink)] truncate">{item.label}</span>
                <span className="font-mono text-xs text-[var(--mute)] flex-shrink-0">
                  {item.meta ? `${item.meta} · ` : ''}
                  <strong className="text-[var(--ink)]">{item.value}%</strong>
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[var(--tint)] border border-[var(--ink)] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    colorMap[item.accent ?? 'blue']
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, item.value))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface TrendPoint {
  label: string;
  value: number;
  sublabel?: string;
}

export function TrendColumnChart({
  title,
  eyebrow,
  points,
  emptyMessage = 'No recent sessions recorded yet.',
}: {
  title: string;
  eyebrow: string;
  points: TrendPoint[];
  emptyMessage?: string;
}) {
  return (
    <div className="rv-panel p-5 sm:p-6">
      <span className="rv-eyebrow">{eyebrow}</span>
      <h3 className="text-xl font-extrabold text-[var(--ink)] mt-1 mb-5">{title}</h3>

      {points.length === 0 ? (
        <p className="text-sm text-[var(--mute)]">{emptyMessage}</p>
      ) : (
        <div className="flex items-end gap-1.5 sm:gap-3 h-44 sm:h-48 pt-6 pb-2 border-b-2 border-[var(--ink)]">
          {points.map((pt, idx) => (
            <div
              key={`${pt.label}-${idx}`}
              className="flex-1 flex flex-col items-center justify-end h-full min-w-0"
            >
              <span className="font-mono text-[11px] font-bold text-[var(--blue)] mb-1">
                {pt.value}%
              </span>
              <div className="w-full max-w-[44px] flex-1 flex items-end">
                <div
                  className="w-full bg-[var(--blue)] border-2 border-[var(--ink)] rounded-t-md transition-all"
                  style={{ height: `${Math.max(6, Math.min(100, pt.value))}%` }}
                  title={`${pt.label}: ${pt.value}%${pt.sublabel ? ` (${pt.sublabel})` : ''}`}
                />
              </div>
              <span className="font-mono text-[10px] text-[var(--mute)] mt-2 truncate max-w-full">
                {pt.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

