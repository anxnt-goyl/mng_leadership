import { Check, X } from 'lucide-react';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

interface OptionButtonProps {
  index: 0 | 1 | 2 | 3;
  text: string;
  selected: boolean;
  disabled?: boolean;
  revealState?: 'none' | 'correct' | 'incorrect' | 'neutral';
  onSelect: (index: 0 | 1 | 2 | 3) => void;
}

export function OptionButton({
  index,
  text,
  selected,
  disabled = false,
  revealState = 'none',
  onSelect,
}: OptionButtonProps) {
  let stateClass = '';
  if (revealState === 'correct') {
    stateClass = 'rv-option--correct';
  } else if (revealState === 'incorrect') {
    stateClass = 'rv-option--incorrect';
  } else if (selected) {
    stateClass = 'rv-option--selected';
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(index)}
      aria-pressed={selected}
      className={`rv-option ${stateClass} ${disabled ? 'cursor-default' : ''}`}
    >
      <span
        className={`flex-shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-md border-2 font-mono text-xs font-bold ${
          revealState === 'correct'
            ? 'bg-[var(--ok)] border-[var(--ok)] text-white'
            : revealState === 'incorrect'
              ? 'bg-[var(--err)] border-[var(--err)] text-white'
              : selected
                ? 'bg-[var(--blue)] border-[var(--ink)] text-white'
                : 'bg-[var(--paper)] border-[var(--ink)] text-[var(--ink)]'
        }`}
      >
        {revealState === 'correct' ? (
          <Check className="w-4 h-4" />
        ) : revealState === 'incorrect' ? (
          <X className="w-4 h-4" />
        ) : (
          LETTERS[index]
        )}
      </span>
      <span className="text-[15px] sm:text-base font-medium text-[var(--ink)] leading-snug pt-0.5">
        {text}
      </span>
    </button>
  );
}

