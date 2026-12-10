import { BookOpen, CheckCircle2, Flag, History, Lock, XCircle } from 'lucide-react';
import type { Question } from '../types/revizo';
import { BookmarkButton } from './BookmarkButton';
import { Corners } from './Corners';
import { DifficultyBadge } from './DifficultyBadge';
import { OptionButton } from './OptionButton';

interface QuestionCardProps {
  question: Question;
  indexNumber: number;
  totalCount: number;
  selectedOption: number | null;
  onSelectOption: (option: 0 | 1 | 2 | 3) => void;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  markedForRevision?: boolean;
  onToggleMarkForRevision?: () => void;
  mode: 'practice' | 'exam';
  /** In practice mode: true once user has clicked Submit Answer for this question */
  submitted?: boolean;
  /** In practice mode: whether correct answer & explanation should be revealed upon submit */
  instantFeedback?: boolean;
  onSubmitAnswer?: () => void;
  /** In exam mode: Mark for review & Clear response */
  markedForReview?: boolean;
  onToggleMarkForReview?: () => void;
  onClearResponse?: () => void;
}

export function QuestionCard({
  question,
  indexNumber,
  totalCount,
  selectedOption,
  onSelectOption,
  bookmarked,
  onToggleBookmark,
  markedForRevision = false,
  onToggleMarkForRevision,
  mode,
  submitted = false,
  instantFeedback = true,
  onSubmitAnswer,
  markedForReview = false,
  onToggleMarkForReview,
  onClearResponse,
}: QuestionCardProps) {
  const showSolution = mode === 'practice' && submitted && instantFeedback;
  const isCorrect = selectedOption !== null && selectedOption === question.correctAnswer;

  const getOptionRevealState = (idx: 0 | 1 | 2 | 3) => {
    if (!showSolution) return 'none' as const;
    if (idx === question.correctAnswer) return 'correct' as const;
    if (selectedOption === idx && idx !== question.correctAnswer) return 'incorrect' as const;
    return 'neutral' as const;
  };

  return (
    <article className="relative rv-panel rv-panel--shadow-blue p-4 sm:p-7">
      <Corners />

      {/* Top Metadata Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 sm:mb-5 border-b-2 border-[var(--line)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-md bg-[var(--ink)] text-white font-mono text-xs font-semibold">
            Q {String(indexNumber).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
          </span>
          <DifficultyBadge difficulty={question.difficulty} />
          <span className="rv-pill">{question.type}</span>
          {question.isPYQ && (
            <span className="rv-pill rv-pill--orange">
              <History className="w-3 h-3" />
              PYQ {question.year ? `· ${question.year}` : ''}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'practice' && onToggleMarkForRevision && (
            <button
              type="button"
              onClick={onToggleMarkForRevision}
              aria-pressed={markedForRevision}
              title="Mark for later revision (M)"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 font-mono text-xs font-semibold cursor-pointer transition-colors ${
                markedForRevision
                  ? 'bg-[var(--warn-bg)] border-[var(--warn)] text-[var(--warn)]'
                  : 'bg-white border-[var(--line)] text-[var(--mute)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{markedForRevision ? 'Marked for Revision' : 'Revise Later'}</span>
            </button>
          )}
          {mode === 'exam' && onToggleMarkForReview && (
            <button
              type="button"
              onClick={onToggleMarkForReview}
              aria-pressed={markedForReview}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 font-mono text-xs font-semibold cursor-pointer transition-colors ${
                markedForReview
                  ? 'bg-[var(--orange)] border-[var(--ink)] text-[var(--ink)]'
                  : 'bg-white border-[var(--line)] text-[var(--mute)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{markedForReview ? 'Marked for Review' : 'Mark for Review'}</span>
            </button>
          )}
          <BookmarkButton bookmarked={bookmarked} onToggle={onToggleBookmark} />
        </div>
      </div>

      {/* Topic Breadcrumb */}
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-[var(--mute)] mb-3">
        <span className="font-semibold text-[var(--blue)]">{question.subject}</span>
        <span>/</span>
        <span>{question.unit}</span>
        <span>/</span>
        <span className="font-semibold text-[var(--ink)]">{question.topic}</span>
      </div>

      {/* Shared Case Study Passage if present */}
      {question.casePassage && (
        <div className="mb-5 p-4 rounded-xl bg-[var(--tint)] border-l-4 border-[var(--blue)] border-y border-r border-[var(--line)]">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--blue)] mb-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Case Study Context</span>
          </div>
          <p className="text-sm text-[var(--ink)] leading-relaxed whitespace-pre-line">
            {question.casePassage}
          </p>
        </div>
      )}

      {/* Question Statement */}
      <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)] leading-snug mb-5">
        {question.question}
      </h2>

      {/* 4 Options */}
      <div className="flex flex-col gap-3">
        {question.options.map((opt, idx) => {
          const optionIndex = idx as 0 | 1 | 2 | 3;
          return (
            <OptionButton
              key={optionIndex}
              index={optionIndex}
              text={opt}
              selected={selectedOption === optionIndex}
              disabled={mode === 'practice' && submitted}
              revealState={getOptionRevealState(optionIndex)}
              onSelect={onSelectOption}
            />
          );
        })}
      </div>

      {/* Action bar inside card */}
      {mode === 'practice' && !submitted && onSubmitAnswer && (
        <div className="mt-6 pt-4 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="font-mono text-xs text-[var(--mute)] hidden sm:block">
            Select an option (1–4) and submit to lock your answer.
          </p>
          <button
            type="button"
            disabled={selectedOption === null}
            onClick={onSubmitAnswer}
            className="rv-btn rv-btn--blue w-full sm:w-auto sm:ml-auto"
          >
            Submit Answer
          </button>
        </div>
      )}

      {mode === 'practice' && submitted && !instantFeedback && (
        <div className="mt-5 p-3.5 rounded-xl bg-[var(--tint)] border-2 border-[var(--ink)] flex items-center gap-2.5 text-sm font-medium text-[var(--ink)]">
          <Lock className="w-4 h-4 text-[var(--blue)] flex-shrink-0" />
          <span>
            Answer recorded. Instant feedback is disabled — solutions and explanations will appear when you finish the practice set.
          </span>
        </div>
      )}

      {mode === 'exam' && onClearResponse && (
        <div className="mt-5 pt-4 border-t border-[var(--line)] flex items-center justify-between gap-3">
          <span className="font-mono text-xs text-[var(--mute)]">
            {selectedOption !== null
              ? 'Response saved locally'
              : 'No option selected yet'}
          </span>
          <button
            type="button"
            disabled={selectedOption === null}
            onClick={onClearResponse}
            className="rv-btn rv-btn--ghost rv-btn--sm"
          >
            Clear Response
          </button>
        </div>
      )}

      {/* Explanation Panel (Only after Submit in Practice mode with Instant Feedback ON) */}
      {showSolution && (
        <div
          className={`mt-6 p-4 sm:p-5 rounded-xl border-2 ${
            isCorrect
              ? 'bg-[var(--ok-bg)] border-[var(--ok)]'
              : 'bg-[var(--err-bg)] border-[var(--err)]'
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            {isCorrect ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--ok)]" />
            ) : (
              <XCircle className="w-5 h-5 text-[var(--err)]" />
            )}
            <span
              className={`font-display font-extrabold text-base ${
                isCorrect ? 'text-[var(--ok)]' : 'text-[var(--err)]'
              }`}
            >
              {isCorrect
                ? 'Correct Answer'
                : `Incorrect — Correct option is ${['A', 'B', 'C', 'D'][question.correctAnswer]}`}
            </span>
          </div>
          <p className="text-sm text-[var(--ink)] leading-relaxed">{question.explanation}</p>
        </div>
      )}
    </article>
  );
}

