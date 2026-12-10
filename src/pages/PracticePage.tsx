import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  RotateCcw,
  Settings2,
  Shuffle,
  Target,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { QuestionCard } from '../components/QuestionCard';
import { ResultSummary } from '../components/ResultSummary';
import { useRevizo } from '../context/RevizoContext';
import type { Difficulty, MockTestResult, PracticeModeType, Question } from '../types/revizo';
import { ALL_DIFFICULTIES, shuffleArray } from '../utils/analytics';

export function PracticePage() {
  const {
    store,
    recordAttempt,
    toggleBookmark,
    toggleMarkForRevision,
    updatePreferences,
  } = useRevizo();
  const [searchParams, setSearchParams] = useSearchParams();

  // Query parameters allow other pages to launch targeted practice sessions directly
  const urlMode = (searchParams.get('mode') as PracticeModeType | null) ?? 'practice';
  const urlSubject = searchParams.get('subject') ?? 'All';
  const urlTopic = searchParams.get('topic') ?? 'All';
  const urlDifficulty = (searchParams.get('difficulty') as 'All' | Difficulty | null) ?? 'All';
  const urlYear = searchParams.get('year') ?? 'All';
  const urlPaper = searchParams.get('paperTitle') ?? 'All';

  const [subjectFilter, setSubjectFilter] = useState<string>(urlSubject);
  const [topicFilter, setTopicFilter] = useState<string>(urlTopic);
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>(urlDifficulty);
  const [yearFilter, setYearFilter] = useState<string>(urlYear);
  const [paperFilter, setPaperFilter] = useState<string>(urlPaper);
  const [sourceMode, setSourceMode] = useState<PracticeModeType>(urlMode);
  const [questionLimit, setQuestionLimit] = useState<number>(
    store.preferences.defaultPracticeCount || 15
  );
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Sync filters if URL params change explicitly
  useEffect(() => {
    setSubjectFilter(searchParams.get('subject') ?? 'All');
    setTopicFilter(searchParams.get('topic') ?? 'All');
    setDifficultyFilter(
      (searchParams.get('difficulty') as 'All' | Difficulty | null) ?? 'All'
    );
    setYearFilter(searchParams.get('year') ?? 'All');
    setPaperFilter(searchParams.get('paperTitle') ?? 'All');
    setSourceMode((searchParams.get('mode') as PracticeModeType | null) ?? 'practice');
  }, [searchParams]);

  const subjects = useMemo(
    () => Array.from(new Set(store.questionBank.map((q) => q.subject))).sort(),
    [store.questionBank]
  );

  const topics = useMemo(() => {
    const filtered =
      subjectFilter === 'All'
        ? store.questionBank
        : store.questionBank.filter((q) => q.subject === subjectFilter);
    return Array.from(new Set(filtered.map((q) => q.topic))).sort();
  }, [store.questionBank, subjectFilter]);

  // Compute candidate pool based on mode & filters
  const candidatePool = useMemo(() => {
    const bookmarkSet = new Set(store.bookmarks);
    return store.questionBank.filter((q) => {
      if (sourceMode === 'bookmarks' && !bookmarkSet.has(q.id)) return false;
      if (sourceMode === 'incorrect' && !store.questionProgress[q.id]?.inIncorrectBank) {
        return false;
      }
      if (sourceMode === 'pyq' && !q.isPYQ) return false;
      if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
      if (topicFilter !== 'All' && q.topic !== topicFilter) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
      if (yearFilter !== 'All' && String(q.year ?? '') !== yearFilter) return false;
      if (paperFilter !== 'All' && (q.paperTitle ?? '') !== paperFilter) return false;
      return true;
    });
  }, [
    store.questionBank,
    store.bookmarks,
    store.questionProgress,
    sourceMode,
    subjectFilter,
    topicFilter,
    difficultyFilter,
    yearFilter,
    paperFilter,
  ]);

  const [sessionQuestions, setSessionQuestions] = useState<Question[]>(() => {
    const ordered = store.preferences.shuffleQuestions
      ? shuffleArray(candidatePool)
      : candidatePool;
    return questionLimit > 0 ? ordered.slice(0, questionLimit) : ordered;
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number | null>>({});
  const [submittedIds, setSubmittedIds] = useState<Record<string, boolean>>({});
  const [sessionStartedAt, setSessionStartedAt] = useState<string>(() =>
    new Date().toISOString()
  );
  const [completedResult, setCompletedResult] = useState<MockTestResult | null>(null);

  const buildSession = useCallback(
    (pool: Question[], limit: number, shouldShuffle: boolean) => {
      const ordered = shouldShuffle ? shuffleArray(pool) : pool;
      const sliced = limit > 0 ? ordered.slice(0, limit) : ordered;
      setSessionQuestions(sliced);
      setCurrentIndex(0);
      setSelectedOptions({});
      setSubmittedIds({});
      setSessionStartedAt(new Date().toISOString());
      setCompletedResult(null);
    },
    []
  );

  // Only rebuild automatically when explicit filter criteria or questionBank length change,
  // NOT when store.questionProgress or store.bookmarks mutate during an active practice session!
  const filterSignature = `${sourceMode}|${subjectFilter}|${topicFilter}|${difficultyFilter}|${yearFilter}|${paperFilter}|${questionLimit}|${store.preferences.shuffleQuestions}|${store.questionBank.length}`;
  const [appliedSignature, setAppliedSignature] = useState(filterSignature);
  if (appliedSignature !== filterSignature) {
    setAppliedSignature(filterSignature);
    const ordered = store.preferences.shuffleQuestions
      ? shuffleArray(candidatePool)
      : candidatePool;
    const sliced = questionLimit > 0 ? ordered.slice(0, questionLimit) : ordered;
    setSessionQuestions(sliced);
    setCurrentIndex(0);
    setSelectedOptions({});
    setSubmittedIds({});
    setSessionStartedAt(new Date().toISOString());
    setCompletedResult(null);
  }

  const currentQuestion = sessionQuestions[currentIndex] ?? null;
  const currentSelected = currentQuestion ? (selectedOptions[currentQuestion.id] ?? null) : null;
  const isCurrentSubmitted = currentQuestion ? Boolean(submittedIds[currentQuestion.id]) : false;

  const handleSelectOption = useCallback(
    (optIdx: 0 | 1 | 2 | 3) => {
      if (!currentQuestion || submittedIds[currentQuestion.id]) return;
      setSelectedOptions((prev) => ({ ...prev, [currentQuestion.id]: optIdx }));
    },
    [currentQuestion, submittedIds]
  );

  const handleSubmitCurrent = useCallback(() => {
    if (!currentQuestion) return;
    const chosen = selectedOptions[currentQuestion.id];
    if (chosen === null || chosen === undefined || submittedIds[currentQuestion.id]) return;

    recordAttempt(currentQuestion.id, chosen, sourceMode);
    setSubmittedIds((prev) => ({ ...prev, [currentQuestion.id]: true }));
  }, [currentQuestion, selectedOptions, submittedIds, recordAttempt, sourceMode]);

  const handleFinishSession = useCallback(() => {
    const submittedCount = sessionQuestions.filter((q) => submittedIds[q.id]).length;
    if (sessionQuestions.length === 0) return;

    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    const answers: Record<string, number | null> = {};

    for (const q of sessionQuestions) {
      if (!submittedIds[q.id]) {
        answers[q.id] = null;
        unattemptedCount += 1;
      } else {
        const ans = selectedOptions[q.id] ?? null;
        answers[q.id] = ans;
        if (ans === q.correctAnswer) correctCount += 1;
        else incorrectCount += 1;
      }
    }

    const attempted = correctCount + incorrectCount;
    const now = new Date().toISOString();
    const elapsed = Math.max(
      1,
      Math.round((new Date(now).getTime() - new Date(sessionStartedAt).getTime()) / 1000)
    );

    setCompletedResult({
      id: `practice_${Date.now()}`,
      title: `Practice Session${topicFilter !== 'All' ? ` — ${topicFilter}` : ''} (${submittedCount}/${sessionQuestions.length} submitted)`,
      mode: 'custom',
      questionIds: sessionQuestions.map((q) => q.id),
      durationMinutes: Math.max(1, Math.round(elapsed / 60)),
      startedAt: sessionStartedAt,
      submittedAt: now,
      timeTakenSeconds: elapsed,
      answers,
      markedForReview: [],
      score: correctCount,
      totalQuestions: sessionQuestions.length,
      correctCount,
      incorrectCount,
      unattemptedCount,
      accuracy: attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0,
      autoSubmitted: false,
    });
  }, [sessionQuestions, submittedIds, selectedOptions, sessionStartedAt, topicFilter]);

  // Keyboard shortcuts for crisp, rapid revision
  useEffect(() => {
    if (!currentQuestion || completedResult) return undefined;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;

      if (e.key === '1') handleSelectOption(0);
      else if (e.key === '2') handleSelectOption(1);
      else if (e.key === '3') handleSelectOption(2);
      else if (e.key === '4') handleSelectOption(3);
      else if (e.key.toLowerCase() === 'b') toggleBookmark(currentQuestion.id);
      else if (e.key.toLowerCase() === 'm') toggleMarkForRevision(currentQuestion.id);
      else if (e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(sessionQuestions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter') {
        if (!isCurrentSubmitted && currentSelected !== null) {
          e.preventDefault();
          handleSubmitCurrent();
        } else if (isCurrentSubmitted && currentIndex < sessionQuestions.length - 1) {
          e.preventDefault();
          setCurrentIndex((i) => i + 1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    currentQuestion,
    completedResult,
    handleSelectOption,
    toggleBookmark,
    toggleMarkForRevision,
    sessionQuestions.length,
    isCurrentSubmitted,
    currentSelected,
    handleSubmitCurrent,
    currentIndex,
  ]);

  const submittedCount = sessionQuestions.filter((q) => submittedIds[q.id]).length;
  const bookmarkSet = useMemo(() => new Set(store.bookmarks), [store.bookmarks]);

  const resetAllFilters = () => {
    setSourceMode('practice');
    setSubjectFilter('All');
    setTopicFilter('All');
    setDifficultyFilter('All');
    setYearFilter('All');
    setPaperFilter('All');
    setSearchParams({});
  };

  if (store.questionBank.length === 0) {
    return (
      <div className="space-y-6">
        <header className="space-y-2">
          <span className="rv-eyebrow">Interactive Engine</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">
            MCQ Practice Engine
          </h1>
        </header>
        <EmptyState
          eyebrow="Empty Bank"
          title="No questions available to practice."
          description="Import your question bank JSON (or load the attached MBAM 0002 bank) to start practicing."
          actionLabel="Import Question Bank"
          actionTo="/import"
          icon={<Target className="w-5 h-5" />}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Compact Header & Controls */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="rv-eyebrow">
            {sourceMode === 'bookmarks'
              ? 'Bookmarks Practice'
              : sourceMode === 'incorrect'
                ? 'Incorrect Questions Reattempt'
                : sourceMode === 'pyq'
                  ? 'PYQ Practice'
                  : 'MCQ Practice Engine'}
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--ink)] mt-1">
            {topicFilter !== 'All'
              ? topicFilter
              : subjectFilter !== 'All'
                ? subjectFilter
                : 'Focused Question Practice'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            className={`rv-btn rv-btn--sm ${showSettings ? 'rv-btn--blue' : 'rv-btn--ghost'}`}
          >
            <Settings2 className="w-4 h-4" />
            <span>Practice Settings</span>
          </button>

          <button
            type="button"
            onClick={() => updatePreferences({ focusMode: !store.preferences.focusMode })}
            className="rv-btn rv-btn--ghost rv-btn--sm"
            title="Hide sidebar for distraction-free solving"
          >
            {store.preferences.focusMode ? (
              <>
                <Minimize2 className="w-4 h-4" />
                <span>Show Sidebar</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" />
                <span>Focus Mode</span>
              </>
            )}
          </button>

          {sessionQuestions.length > 0 && !completedResult && (
            <button
              type="button"
              onClick={handleFinishSession}
              className="rv-btn rv-btn--orange rv-btn--sm"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Finish &amp; Review</span>
            </button>
          )}
        </div>
      </header>

      {/* Practice Settings Panel */}
      {showSettings && (
        <section className="rv-panel rv-panel--shadow-ink p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
            <h2 className="text-lg font-extrabold text-[var(--ink)]">
              Configure Practice Session
            </h2>
            <button
              type="button"
              onClick={resetAllFilters}
              className="font-mono text-xs font-semibold text-[var(--blue)] hover:underline cursor-pointer"
            >
              Reset all filters
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                Source Pool
              </label>
              <select
                value={sourceMode}
                onChange={(e) => setSourceMode(e.target.value as PracticeModeType)}
                className="rv-select"
              >
                <option value="practice">All Questions</option>
                <option value="pyq">PYQs Only</option>
                <option value="bookmarks">Bookmarked Only</option>
                <option value="incorrect">Incorrect Bank Only</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                Subject
              </label>
              <select
                value={subjectFilter}
                onChange={(e) => {
                  setSubjectFilter(e.target.value);
                  setTopicFilter('All');
                }}
                className="rv-select"
              >
                <option value="All">All Subjects</option>
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                Topic
              </label>
              <select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="rv-select"
              >
                <option value="All">All Topics</option>
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                Difficulty
              </label>
              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as 'All' | Difficulty)}
                className="rv-select"
              >
                <option value="All">All Difficulties</option>
                {ALL_DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--line)]">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[var(--mute)]">
                  QUESTIONS:
                </span>
                {[10, 15, 25, 50, 0].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      setQuestionLimit(cnt);
                      updatePreferences({ defaultPracticeCount: cnt });
                    }}
                    className={`px-2.5 py-1 rounded-md border font-mono text-xs font-semibold cursor-pointer ${
                      questionLimit === cnt
                        ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                        : 'bg-white text-[var(--ink)] border-[var(--line)]'
                    }`}
                  >
                    {cnt === 0 ? 'All' : cnt}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={store.preferences.shuffleQuestions}
                  onChange={(e) => updatePreferences({ shuffleQuestions: e.target.checked })}
                  className="w-4 h-4 accent-[var(--blue)]"
                />
                <Shuffle className="w-3.5 h-3.5 text-[var(--mute)]" />
                <span>Shuffle questions</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={store.preferences.instantFeedback}
                  onChange={(e) => updatePreferences({ instantFeedback: e.target.checked })}
                  className="w-4 h-4 accent-[var(--blue)]"
                />
                <span>Instant answer feedback</span>
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                buildSession(candidatePool, questionLimit, store.preferences.shuffleQuestions)
              }
              className="rv-btn rv-btn--tint rv-btn--sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart Set ({candidatePool.length} available)</span>
            </button>
          </div>
        </section>
      )}

      {/* Results screen if user finished session */}
      {completedResult ? (
        <ResultSummary
          result={completedResult}
          questionBank={store.questionBank}
          bookmarks={store.bookmarks}
          onToggleBookmark={toggleBookmark}
          onClose={() =>
            buildSession(candidatePool, questionLimit, store.preferences.shuffleQuestions)
          }
          closeLabel="Start New Practice Set"
        />
      ) : sessionQuestions.length === 0 ? (
        <EmptyState
          eyebrow="No Matching Questions"
          title="No questions match these practice filters."
          description="Try broadening your subject, topic, or difficulty filter, or import more questions."
          actionLabel="Reset Practice Filters"
          onAction={resetAllFilters}
        />
      ) : (
        <>
          {/* Progress & Quick Jump Strip */}
          <div className="rv-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span>
                Progress:{' '}
                <strong className="text-[var(--blue)]">
                  {submittedCount}/{sessionQuestions.length} submitted
                </strong>
              </span>
              <span className="text-[var(--mute)] hidden md:inline">
                Shortcuts: [1–4] Select · [Enter] Submit/Next · [←/→] Navigate · [B] Bookmark ·
                [M] Revise Later
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--tint)] border border-[var(--ink)] overflow-hidden">
              <div
                className="h-full bg-[var(--blue)] transition-all duration-200"
                style={{
                  width: `${Math.round(((currentIndex + 1) / sessionQuestions.length) * 100)}%`,
                }}
              />
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-1">
              {sessionQuestions.map((q, idx) => {
                const isCur = idx === currentIndex;
                const isSub = Boolean(submittedIds[q.id]);
                const chosen = selectedOptions[q.id];
                const isRight = isSub && chosen === q.correctAnswer;
                const instant = store.preferences.instantFeedback;

                let cls = 'bg-white border-[var(--line)] text-[var(--ink)]';
                if (isSub && instant) {
                  cls = isRight
                    ? 'bg-[var(--ok)] border-[var(--ok)] text-white'
                    : 'bg-[var(--err)] border-[var(--err)] text-white';
                } else if (isSub) {
                  cls = 'bg-[var(--ink)] border-[var(--ink)] text-white';
                }
                if (isCur) {
                  cls += ' ring-2 ring-offset-1 ring-[var(--blue)] font-bold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`w-8 h-7 rounded border font-mono text-xs cursor-pointer ${cls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Question Card */}
          {currentQuestion && (
            <QuestionCard
              question={currentQuestion}
              indexNumber={currentIndex + 1}
              totalCount={sessionQuestions.length}
              selectedOption={currentSelected}
              onSelectOption={handleSelectOption}
              bookmarked={bookmarkSet.has(currentQuestion.id)}
              onToggleBookmark={() => toggleBookmark(currentQuestion.id)}
              markedForRevision={Boolean(
                store.questionProgress[currentQuestion.id]?.markedForRevision
              )}
              onToggleMarkForRevision={() => toggleMarkForRevision(currentQuestion.id)}
              mode="practice"
              submitted={isCurrentSubmitted}
              instantFeedback={store.preferences.instantFeedback}
              onSubmitAnswer={handleSubmitCurrent}
            />
          )}

          {/* Question Navigation Bar */}
          <div className="flex items-center justify-between gap-2.5 sm:gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="rv-btn rv-btn--ghost flex-1 sm:flex-none"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {currentIndex < sessionQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(sessionQuestions.length - 1, i + 1))
                }
                className="rv-btn rv-btn--blue flex-1 sm:flex-none"
              >
                <span>Next Question</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinishSession}
                className="rv-btn rv-btn--orange flex-1 sm:flex-none"
              >
                <CheckSquare className="w-4 h-4" />
                <span>Finish &amp; Review</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
