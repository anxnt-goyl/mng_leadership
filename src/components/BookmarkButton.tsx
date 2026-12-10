import { Bookmark } from 'lucide-react';

interface BookmarkButtonProps {
  bookmarked: boolean;
  onToggle: () => void;
  compact?: boolean;
}

export function BookmarkButton({ bookmarked, onToggle, compact = false }: BookmarkButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={bookmarked}
      title={bookmarked ? 'Remove bookmark (B)' : 'Bookmark question (B)'}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 font-mono text-xs font-semibold transition-colors cursor-pointer ${
        bookmarked
          ? 'bg-[var(--orange)] border-[var(--ink)] text-[var(--ink)]'
          : 'bg-white border-[var(--line)] text-[var(--mute)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
      }`}
    >
      <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
      {!compact && <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>}
    </button>
  );
}

