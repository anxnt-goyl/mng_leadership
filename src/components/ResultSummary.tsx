import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Flag, MinusCircle, XCircle } from 'lucide-react';
import type { MockTestResult, Question } from '../types/revizo';
import { BookmarkButton } from './BookmarkButton';
import { Corners } from './Corners';
import { DifficultyBadge } from './DifficultyBadge';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

interface ResultSummaryProps {
  result: MockTestResult;
  questionBank: Question[];
  bookmarks: string[];
  onToggleBookmark: (questionId: string) => void;
  onClose?: () => void;
  closeLabel?: string;
}

type ReviewFilter = 'all' | 'incorrect' | 'unattempted' | 'correct' | 'review';

export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function ResultSummary({
  result,
  questionBank,
  bookmarks,
  onToggleBookmark,
  onClose,
  closeLabel = 'Back',
}: ResultSummaryProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const questionMap = useMemo(
    () => new Map(questionBank.map((q) => [q.id, q])),
    [questionBank]
  );

  const reviewSet = useMemo(() => new Set(result.markedForReview), [result.markedForReview]);
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const items = useMemo(() => {
    return result.questionIds
      .map((id, idx) => {
        const q = questionMap.get(id);
        if (!q) return null;
        const selected = result.answers[id] ?? null;
        const status: 'correct' | 'incorrect' | 'unattempted' =
          selected === null || selected === undefined
            ? 'unattempted'
            : selected === q.correctAnswer
              ? 'correct'
              : 'incorrect';
        return {
          index: idx + 1,
          question: q,
          selected,
          status,
          isMarked: reviewSet.has(id),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [result.questionIds, result.answers, questionMap, reviewSet]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'review') return items.filter((i) => i.isMarked);
    return items.filter((i) => i.status === filter);
  }, [items, filter]);

  const topicBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { topic: string; total: number; correct: number; incorrect: number; unattempted: number }
    >();
    for (const item of items) {
      const cur = map.get(item.question.topic) ?? {
        topic: item.question.topic,
        total: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
      };
      cur.total += 1;
      if (item.status === 'correct') cur.correct += 1;
      else if (item.status === 'incorrect') cur.incorrect += 1;
      else cur.unattempted += 1;
      map.set(item.question.topic, cur);
    }
    return Array.from(map.values());
  }, [items]);

  const scorePercent =
    result.totalQuestions > 0
      ? Math.round((result.score / result.totalQuestions) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Header Summary Card */}
      <section className="relative rv-panel rv-panel--shadow-blue p-6 sm:p-8">
        <Corners />
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <span className="rv-eyebrow">
              {result.autoSubmitted ? 'Auto-Submitted on Timer Expiry' : 'Exam Submitted'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[var(--ink)] mt-2">
              {result.title}
            </h2>
            <p className="font-mono text-xs text-[var(--mute)] mt-1">
              Submitted {new Date(result.submittedAt).toLocaleString()} · Time taken:{' '}
              {formatDuration(result.timeTakenSeconds)}
            </p>
          </div>
          {onClose && (
            <button type="button" onClick={onClose} className="rv-btn rv-btn--ghost">
              {closeLabel}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-4 rounded-xl bg-[var(--ink)] text-white">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--on-ink)]">
              Total Score
            </div>
            <div className="font-display text-3xl font-extrabold mt-1">
              {result.score}
              <span className="text-base font-normal text-[var(--on-ink)]">
                /{result.totalQuestions}
              </span>
            </div>
            <div className="font-mono text-xs text-[var(--orange)] mt-0.5">{scorePercent}%</div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--ok-bg)] border-2 border-[var(--ok)]">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ok)]">
              Correct
            </div>
            <div className="font-display text-3xl font-extrabold text-[var(--ok)] mt-1">
              {result.correctCount}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--err-bg)] border-2 border-[var(--err)]">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--err)]">
              Incorrect
            </div>
            <div className="font-display text-3xl font-extrabold text-[var(--err)] mt-1">
              {result.incorrectCount}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--tint)] border-2 border-[var(--line)]">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--mute)]">
              Unattempted
            </div>
            <div className="font-display text-3xl font-extrabold text-[var(--ink)] mt-1">
              {result.unattemptedCount}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--tint)] border-2 border-[var(--blue)]">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--blue)]">
              Accuracy
            </div>
            <div className="font-display text-3xl font-extrabold text-[var(--blue)] mt-1">
              {result.accuracy}%
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border-2 border-[var(--ink)]">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--mute)] flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Time Taken
            </div>
            <div className="font-display text-xl sm:text-2xl font-extrabold text-[var(--ink)] mt-2">
              {formatDuration(result.timeTakenSeconds)}
            </div>
          </div>
        </div>
      </section>

      {/* Topic-wise breakdown */}
      {topicBreakdown.length > 0 && (
        <section className="rv-panel p-6">
          <span className="rv-eyebrow">Topic Breakdown</span>
          <h3 className="text-xl font-extrabold text-[var(--ink)] mt-1 mb-4">
            Accuracy across tested topics
          </h3>
          <div className="rv-board">
            {topicBreakdown.map((row) => {
              const attempted = row.correct + row.incorrect;
              const acc = attempted > 0 ? Math.round((row.correct / attempted) * 100) : 0;
              return (
                <div
                  key={row.topic}
                  className="rv-board__row py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-[var(--ink)]">{row.topic}</p>
                    <p className="font-mono text-xs text-[var(--mute)]">
                      {row.correct} correct · {row.incorrect} wrong · {row.unattempted} skipped
                    </p>
                  </div>
                  <div className="flex items-center gap-3 w-full sm:w-auto sm:min-w-[200px]">
                    <div className="flex-1 h-2.5 bg-[var(--tint)] rounded-full overflow-hidden border border-[var(--ink)]">
                      <div
                        className="h-full bg-[var(--blue)]"
                        style={{ width: `${acc}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs font-bold text-[var(--ink)] w-10 text-right">
                      {acc}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Detailed question-wise analysis */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rv-eyebrow">Detailed Solutions</span>
            <h3 className="text-2xl font-extrabold text-[var(--ink)] mt-1">
              Question-wise Analysis
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', `All (${items.length})`],
                ['incorrect', `Incorrect (${result.incorrectCount})`],
                ['unattempted', `Unattempted (${result.unattemptedCount})`],
                ['correct', `Correct (${result.correctCount})`],
                ['review', `Marked (${result.markedForReview.length})`],
              ] as [ReviewFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rv-btn rv-btn--sm ${
                  filter === key ? 'rv-btn--blue' : 'rv-btn--ghost'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="rv-panel p-6 text-sm text-[var(--mute)]">
            No questions match the selected filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map(({ index, question, selected, status, isMarked }) => (
              <article key={question.id} className="rv-panel p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--line)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--ink)] text-white">
                      Q{String(index).padStart(2, '0')}
                    </span>
                    <DifficultyBadge difficulty={question.difficulty} />
                    <span className="font-mono text-xs text-[var(--mute)]">
                      {question.topic}
                    </span>
                    {isMarked && (
                      <span className="rv-pill rv-pill--orange">
                        <Flag className="w-3 h-3" /> Marked
                      </span>
                    )}
                    {status === 'correct' && (
                      <span className="rv-pill rv-pill--ok">
                        <CheckCircle2 className="w-3 h-3" /> Correct
                      </span>
                    )}
                    {status === 'incorrect' && (
                      <span className="rv-pill rv-pill--err">
                        <XCircle className="w-3 h-3" /> Incorrect
                      </span>
                    )}
                    {status === 'unattempted' && (
                      <span className="rv-pill">
                        <MinusCircle className="w-3 h-3" /> Unattempted
                      </span>
                    )}
                  </div>
                  <BookmarkButton
                    compact
                    bookmarked={bookmarkSet.has(question.id)}
                    onToggle={() => onToggleBookmark(question.id)}
                  />
                </div>

                {question.casePassage && (
                  <p className="text-xs sm:text-sm bg-[var(--tint)] p-3 rounded-lg border-l-4 border-[var(--blue)] mb-3 text-[var(--ink)]">
                    {question.casePassage}
                  </p>
                )}

                <h4 className="font-bold text-base sm:text-lg text-[var(--ink)] mb-3">
                  {question.question}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                  {question.options.map((opt, oIdx) => {
                    const isAns = oIdx === question.correctAnswer;
                    const isPicked = selected === oIdx;
                    let cls = 'bg-[var(--paper)] border-[var(--line)] text-[var(--ink)]';
                    if (isAns) {
                      cls = 'bg-[var(--ok-bg)] border-[var(--ok)] text-[var(--ink)] font-semibold';
                    } else if (isPicked && !isAns) {
                      cls = 'bg-[var(--err-bg)] border-[var(--err)] text-[var(--err)]';
                    }
                    return (
                      <div
                        key={oIdx}
                        className={`p-2.5 rounded-lg border-2 text-sm flex items-start gap-2 ${cls}`}
                      >
                        <span className="font-mono text-xs font-bold pt-0.5">
                          {LETTERS[oIdx]}.
                        </span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-lg bg-[var(--tint)] border border-[var(--line)] text-sm text-[var(--ink)]">
                  <span className="font-mono text-xs font-bold uppercase text-[var(--blue)] mr-2">
                    Explanation:
                  </span>
                  {question.explanation}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

