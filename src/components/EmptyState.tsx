import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Corners } from './Corners';

interface EmptyStateProps {
  eyebrow?: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  secondaryTo?: string;
  icon?: ReactNode;
}

export function EmptyState({
  eyebrow = 'No data yet',
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  secondaryLabel,
  secondaryTo,
  icon,
}: EmptyStateProps) {
  return (
    <div className="relative rv-panel rv-panel--shadow-blue p-8 sm:p-10 text-left">
      <Corners />
      <div className="flex flex-col gap-3 max-w-xl">
        <div className="flex items-center gap-3">
          {icon && (
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--tint)] border-2 border-[var(--ink)] text-[var(--blue)]">
              {icon}
            </span>
          )}
          <span className="rv-eyebrow">{eyebrow}</span>
        </div>
        <h3 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)]">{title}</h3>
        <p className="text-sm sm:text-base text-[var(--mute)]">{description}</p>
        {(actionLabel || secondaryLabel) && (
          <div className="flex flex-wrap gap-3 pt-2">
            {actionLabel && actionTo && (
              <Link to={actionTo} className="rv-btn rv-btn--blue">
                {actionLabel}
              </Link>
            )}
            {actionLabel && onAction && !actionTo && (
              <button type="button" onClick={onAction} className="rv-btn rv-btn--blue">
                {actionLabel}
              </button>
            )}
            {secondaryLabel && secondaryTo && (
              <Link to={secondaryTo} className="rv-btn rv-btn--ghost">
                {secondaryLabel}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

