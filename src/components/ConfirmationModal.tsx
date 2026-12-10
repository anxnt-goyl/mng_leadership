import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Corners } from './Corners';

interface ConfirmationModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1b3a]/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rv-modal-title"
      onClick={onCancel}
    >
      <div
        className="relative w-full max-w-md rv-panel rv-panel--shadow-ink p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <Corners />
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-2.5">
            {variant === 'danger' && (
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--err-bg)] text-[var(--err)] border border-[var(--err)]">
                <AlertTriangle className="w-4 h-4" />
              </span>
            )}
            <h3 id="rv-modal-title" className="text-xl font-extrabold text-[var(--ink)]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg border border-transparent hover:border-[var(--ink)] text-[var(--mute)] hover:text-[var(--ink)]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[var(--mute)] mb-6 leading-relaxed">{description}</p>

        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" onClick={onCancel} className="rv-btn rv-btn--ghost rv-btn--sm">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rv-btn rv-btn--sm ${
              variant === 'danger' ? 'rv-btn--danger' : 'rv-btn--blue'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

