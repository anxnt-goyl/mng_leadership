import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Grid,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { EmptyState } from '../components/EmptyState';
import { QuestionCard } from '../components/QuestionCard';
import { QuestionPalette } from '../components/QuestionPalette';
import { ResultSummary } from '../components/ResultSummary';
import { Timer } from '../components/Timer';
import { useRevizo } from '../context/RevizoContext';
import type { MockTestResult } from '../types/revizo';

export function ExamPage() {
  const {
    store,
    updateExamDraft,
    submitExam,
    toggleBookmark,
  } = useRevizo();
  const navigate = useNavigate();

  const [submittedResult, setSubmittedResult] = useState<MockTestResult | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paletteOpenMobile, setPaletteOpenMobile] = useState(false);
  const autoSubmittedRef = useRef(false);

  const draft = store.activeExamDraft;

  const questionMap = useMemo(
    () => new Map(store.questionBank.map((q) => [q.id, q])),
    [store.questionBank]
  );

  const examQuestions = useMemo(() => {
    if (!draft) return [];
    return draft.config.questionIds
      .map((id) => questionMap.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
  }, [draft, questionMap]);

  const handleFinalizeExam = useCallback(
    (auto = false) => {
      if (autoSubmittedRef.current) return;
      autoSubmittedRef.current = true;
      setConfirmOpen(false);
      const res = submitExam(auto);
      if (res) {
        setSubmittedResult(res);
      }
    },
    [submitExam]
  );

  // If timer already expired while user was away, auto-submit immediately
  useEffect(() => {
    if (draft && !submittedResult && Date.now() >= draft.endsAt) {
      handleFinalizeExam(true);
    }
  }, [draft, submittedResult, handleFinalizeExam]);

  // Reset guard if a brand new draft starts
  const draftId = draft?.config.id;
  useEffect(() => {
    if (draftId) {
      autoSubmittedRef.current = false;
    }
  }, [draftId]);

  // Post-submission Analysis Screen
  if (submittedResult) {
    return (
      <div className="min-h-screen bg-[var(--paper)] p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
        <ResultSummary
          result={submittedResult}
          questionBank={store.questionBank}
          bookmarks={store.bookmarks}
          onToggleBookmark={toggleBookmark}
          onClose={() => navigate('/mock-tests')}
          closeLabel="Back to Mock Tests"
        />
      </div>
    );
  }

  // No active exam
  if (!draft || examQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-[var(--paper)] p-6 flex items-center justify-center">
        <div className="max-w-lg w-full">
          <EmptyState
            eyebrow="Exam Mode"
            title="No active mock test in progress."
            description="Configure a Full-Length, Unit, Topic, Custom, or PYQ Paper test to launch the distraction-free Exam Mode engine."
            actionLabel="Go to Mock Tests"
            actionTo="/mock-tests"
            secondaryLabel="Go to Dashboard"
            secondaryTo="/"
          />
        </div>
      </div>
    );
  }

  const currentIdx = Math.min(Math.max(0, draft.currentIndex), examQuestions.length - 1);
  const currentQuestion = examQuestions[currentIdx];
  const selectedOption = draft.answers[currentQuestion.id] ?? null;
  const markedSet = new Set(draft.markedForReview);
  const bookmarkSet = new Set(store.bookmarks);

  const answeredCount = draft.config.questionIds.filter(
    (id) => draft.answers[id] !== null && draft.answers[id] !== undefined
  ).length;
  const unansweredCount = draft.config.questionIds.length - answeredCount;

  const setOption = (opt: 0 | 1 | 2 | 3) => {
    updateExamDraft({
      answers: { ...draft.answers, [currentQuestion.id]: opt },
    });
  };

  const clearResponse = () => {
    const next = { ...draft.answers };
    delete next[currentQuestion.id];
    updateExamDraft({ answers: next });
  };

  const toggleReview = () => {
    const exists = markedSet.has(currentQuestion.id);
    const next = exists
      ? draft.markedForReview.filter((id) => id !== currentQuestion.id)
      : [...draft.markedForReview, currentQuestion.id];
    updateExamDraft({ markedForReview: next });
  };

  const jumpTo = (idx: number) => {
    updateExamDraft({ currentIndex: idx });
    setPaletteOpenMobile(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)]">
      {/* Exam Mode Top Bar */}
      <header className="sticky top-0 z-30 bg-[var(--ink)] text-white border-b-4 border-[var(--orange)]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[var(--orange)]">
              <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Exam Mode · Answers Locked on Submit</span>
            </div>
            <h1 className="font-display text-base sm:text-xl font-extrabold text-white truncate">
              {draft.config.title}
            </h1>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 flex-wrap">
            <Timer endsAt={draft.endsAt} onExpire={() => handleFinalizeExam(true)} />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpenMobile((o) => !o)}
                className="lg:hidden rv-btn rv-btn--ghost rv-btn--sm"
              >
                <Grid className="w-4 h-4" />
                <span>Palette</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="rv-btn rv-btn--orange rv-btn--sm"
              >
                <CheckSquare className="w-4 h-4" />
                <span>Submit Test</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Exam Grid */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          <QuestionCard
            question={currentQuestion}
            indexNumber={currentIdx + 1}
            totalCount={examQuestions.length}
            selectedOption={selectedOption}
            onSelectOption={setOption}
            bookmarked={bookmarkSet.has(currentQuestion.id)}
            onToggleBookmark={() => toggleBookmark(currentQuestion.id)}
            mode="exam"
            markedForReview={markedSet.has(currentQuestion.id)}
            onToggleMarkForReview={toggleReview}
            onClearResponse={clearResponse}
          />

          <div className="flex items-center justify-between gap-2.5 sm:gap-3">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => jumpTo(Math.max(0, currentIdx - 1))}
              className="rv-btn rv-btn--ghost flex-1 sm:flex-none"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex-1 sm:flex-none flex items-center justify-end gap-2.5">
              {currentIdx < examQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => jumpTo(Math.min(examQuestions.length - 1, currentIdx + 1))}
                  className="rv-btn rv-btn--blue w-full sm:w-auto"
                >
                  <span>Next Question</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="rv-btn rv-btn--orange w-full sm:w-auto"
                >
                  <CheckSquare className="w-4 h-4" />
                  <span>Review &amp; Submit</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Question Palette */}
        <div className="hidden lg:block lg:col-span-4 sticky top-24">
          <QuestionPalette
            questionIds={draft.config.questionIds}
            currentIndex={currentIdx}
            answers={draft.answers}
            markedForReview={draft.markedForReview}
            onJump={jumpTo}
          />
        </div>
      </div>

      {/* Mobile Palette Drawer */}
      {paletteOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-[#0b1b3a]/70 flex items-end sm:items-center justify-center p-4 lg:hidden"
          onClick={() => setPaletteOpenMobile(false)}
        >
          <div className="w-full max-w-md space-y-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPaletteOpenMobile(false)}
                className="rv-btn rv-btn--ghost rv-btn--sm"
              >
                <X className="w-4 h-4" /> Close
              </button>
            </div>
            <QuestionPalette
              questionIds={draft.config.questionIds}
              currentIndex={currentIdx}
              answers={draft.answers}
              markedForReview={draft.markedForReview}
              onJump={jumpTo}
            />
          </div>
        </div>
      )}

      <ConfirmationModal
        open={confirmOpen}
        title="Submit Exam Now?"
        description={`You have answered ${answeredCount} of ${examQuestions.length} questions (${unansweredCount} unanswered, ${draft.markedForReview.length} marked for review). Answers cannot be changed after final submission.`}
        confirmLabel="Submit Test"
        cancelLabel="Continue Exam"
        onConfirm={() => handleFinalizeExam(false)}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
