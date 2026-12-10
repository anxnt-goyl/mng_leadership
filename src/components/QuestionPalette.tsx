interface QuestionPaletteProps {
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, number | null>;
  markedForReview: string[];
  onJump: (index: number) => void;
}

export function QuestionPalette({
  questionIds,
  currentIndex,
  answers,
  markedForReview,
  onJump,
}: QuestionPaletteProps) {
  const reviewSet = new Set(markedForReview);
  const answeredCount = questionIds.filter(
    (id) => answers[id] !== null && answers[id] !== undefined
  ).length;
  const reviewCount = markedForReview.length;
  const unansweredCount = questionIds.length - answeredCount;

  return (
    <aside className="rv-panel p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="rv-eyebrow">Question Palette</span>
        <span className="font-mono text-xs text-[var(--mute)]">
          {answeredCount}/{questionIds.length}
        </span>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 mb-4 pb-3 border-b border-[var(--line)] font-mono text-[11px] text-[var(--mute)]">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[var(--ok)] inline-block" />
          <span>Answered ({answeredCount})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[var(--paper)] border border-[var(--ink)] inline-block" />
          <span>Unanswered ({unansweredCount})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[var(--orange)] border border-[var(--ink)] inline-block" />
          <span>Review ({reviewCount})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[var(--blue)] inline-block" />
          <span>Current</span>
        </div>
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2 max-h-[340px] overflow-y-auto pr-1">
        {questionIds.map((qId, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = answers[qId] !== null && answers[qId] !== undefined;
          const isReview = reviewSet.has(qId);

          let cls = 'bg-white border-[var(--line)] text-[var(--ink)] hover:border-[var(--ink)]';
          if (isReview && isAnswered) {
            cls = 'bg-[var(--orange)] border-[var(--ink)] text-[var(--ink)] ring-2 ring-[var(--ok)]';
          } else if (isReview) {
            cls = 'bg-[var(--orange)] border-[var(--ink)] text-[var(--ink)]';
          } else if (isAnswered) {
            cls = 'bg-[var(--ok)] border-[var(--ok)] text-white';
          }

          if (isCurrent) {
            cls += ' ring-2 ring-offset-1 ring-[var(--blue)] font-extrabold';
          }

          return (
            <button
              key={qId}
              type="button"
              onClick={() => onJump(idx)}
              aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ', unanswered'}${isReview ? ', marked for review' : ''}`}
              className={`h-10 rounded-md border-2 font-mono text-xs font-semibold transition-all cursor-pointer ${cls}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

