import type { Difficulty } from '../types/revizo';

const STYLE_MAP: Record<Difficulty, string> = {
  Easy: 'bg-[#ecfdf5] text-[#0f766e] border-[#0f766e]',
  Medium: 'bg-[#eef2ff] text-[#2347f5] border-[#2347f5]',
  Hard: 'bg-[#fffbeb] text-[#b45309] border-[#b45309]',
  'Super Hard': 'bg-[#fff1f2] text-[#be123c] border-[#be123c]',
  'Case Study': 'bg-[#0b1b3a] text-white border-[#0b1b3a]',
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border font-mono text-[11px] font-semibold uppercase tracking-wide ${
        STYLE_MAP[difficulty] ?? 'bg-white text-[var(--ink)] border-[var(--ink)]'
      }`}
    >
      {difficulty}
    </span>
  );
}

