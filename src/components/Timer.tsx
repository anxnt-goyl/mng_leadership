import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface TimerProps {
  endsAt: number;
  onExpire: () => void;
}

export function Timer({ endsAt, onExpire }: TimerProps) {
  const [remainingSec, setRemainingSec] = useState(() =>
    Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
  );

  useEffect(() => {
    const tick = () => {
      const next = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemainingSec(next);
      if (next <= 0) {
        onExpire();
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [endsAt, onExpire]);

  const hours = Math.floor(remainingSec / 3600);
  const mins = Math.floor((remainingSec % 3600) / 60);
  const secs = remainingSec % 60;

  const formatted =
    hours > 0
      ? `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const isCritical = remainingSec <= 60;
  const isWarning = remainingSec > 60 && remainingSec <= 300;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border-2 font-mono text-sm font-semibold ${
        isCritical
          ? 'bg-[var(--err-bg)] border-[var(--err)] text-[var(--err)]'
          : isWarning
            ? 'bg-[var(--warn-bg)] border-[var(--warn)] text-[var(--warn)]'
            : 'bg-white border-[var(--ink)] text-[var(--ink)]'
      }`}
      aria-live="polite"
      aria-label={`Time remaining ${formatted}`}
    >
      <Clock className="w-4 h-4" />
      <span>{formatted}</span>
    </div>
  );
}

