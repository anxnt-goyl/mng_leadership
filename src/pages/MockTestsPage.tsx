import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, Clock, Eye, History, Play, ShieldAlert } from 'lucide-react';
import { Corners } from '../components/Corners';
import { EmptyState } from '../components/EmptyState';
import { ResultSummary, formatDuration } from '../components/ResultSummary';
import { useRevizo } from '../context/RevizoContext';
import type { Difficulty, MockTestConfig, MockTestMode, MockTestResult } from '../types/revizo';
import {
  ALL_DIFFICULTIES,
  buildCustomMockQuestions,
  groupPyqPapers,
  shuffleArray,
} from '../utils/analytics';

export function MockTestsPage() {
  const { store, topicStats, startExam, toggleBookmark } = useRevizo();
  const navigate = useNavigate();

  const [builderMode, setBuilderMode] = useState<MockTestMode>('full-length');
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [selectedUnit, setSelectedUnit] = useState<string>('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(25);
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [weights, setWeights] = useState<Record<Difficulty, number>>({
    Easy: 20,
    Medium: 30,
    Hard: 25,
    'Super Hard': 15,
    'Case Study': 10,
  });

  // Confirmation screen state before launching Exam Mode
  const [pendingConfig, setPendingConfig] = useState<MockTestConfig | null>(null);
  // Inspecting saved test result
  const [inspectResult, setInspectResult] = useState<MockTestResult | null>(null);

  const subjects = useMemo(
    () => Array.from(new Set(store.questionBank.map((q) => q.subject))).sort(),
    [store.questionBank]
  );

  const units = useMemo(() => {
    const src =
      selectedSubject === 'All'
        ? store.questionBank
        : store.questionBank.filter((q) => q.subject === selectedSubject);
    return Array.from(new Set(src.map((q) => q.unit))).sort();
  }, [store.questionBank, selectedSubject]);

  const availableTopics = useMemo(() => {
    return topicStats.filter(
      (t) => selectedSubject === 'All' || t.subject === selectedSubject
    );
  }, [topicStats, selectedSubject]);

  const pyqPapers = useMemo(() => groupPyqPapers(store.questionBank), [store.questionBank]);

  const preparePyqPaperConfirmation = (paper: ReturnType<typeof groupPyqPapers>[number]) => {
    const mix: Partial<Record<Difficulty, number>> = {};
    for (const q of paper.questions) {
      mix[q.difficulty] = (mix[q.difficulty] || 0) + 1;
    }
    setPendingConfig({
      id: `pyq_paper_${Date.now()}`,
      title: `PYQ ${paper.year}: ${paper.paperTitle}`,
      mode: 'pyq-paper',
      questionIds: paper.questions.map((q) => q.id),
      durationMinutes: 60,
      topicsIncluded: Array.from(new Set(paper.questions.map((q) => q.topic))),
      difficultyMix: mix,
      createdAt: new Date().toISOString(),
    });
  };

  const toggleTopic = (topicName: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topicName) ? prev.filter((t) => t !== topicName) : [...prev, topicName]
    );
  };

  const prepareConfirmation = () => {
    let pool = store.questionBank;
    if (selectedSubject !== 'All') {
      pool = pool.filter((q) => q.subject === selectedSubject);
    }

    let title = 'Full-Length Mock Test';
    let chosenQuestions = pool;

    if (builderMode === 'full-length') {
      title =
        selectedSubject === 'All'
          ? 'Full-Length Comprehensive Mock Test'
          : `${selectedSubject} — Full-Length Mock`;
      chosenQuestions = shuffleArray(pool).slice(0, Math.min(questionCount, pool.length));
    } else if (builderMode === 'unit') {
      const targetUnit = selectedUnit || units[0] || '';
      pool = pool.filter((q) => q.unit === targetUnit);
      title = `${targetUnit || 'Unit'} — Unit Mock Test`;
      chosenQuestions = shuffleArray(pool).slice(0, Math.min(questionCount, pool.length));
    } else if (builderMode === 'topic') {
      const activeTopics =
        selectedTopics.length > 0
          ? selectedTopics
          : availableTopics.slice(0, 1).map((t) => t.topic);
      pool = pool.filter((q) => activeTopics.includes(q.topic));
      title =
        activeTopics.length === 1
          ? `${activeTopics[0]} — Topic Mock Test`
          : `Multi-Topic Mock (${activeTopics.length} topics)`;
      chosenQuestions = shuffleArray(pool).slice(0, Math.min(questionCount, pool.length));
    } else if (builderMode === 'custom') {
      if (selectedTopics.length > 0) {
        pool = pool.filter((q) => selectedTopics.includes(q.topic));
      }
      title = `Custom Mock Test (${Math.min(questionCount, pool.length)} Qs)`;
      chosenQuestions = buildCustomMockQuestions(pool, questionCount, weights);
    }

    if (chosenQuestions.length === 0) return;

    const mix: Partial<Record<Difficulty, number>> = {};
    for (const q of chosenQuestions) {
      mix[q.difficulty] = (mix[q.difficulty] || 0) + 1;
    }

    setPendingConfig({
      id: `mock_cfg_${Date.now()}`,
      title,
      mode: builderMode,
      questionIds: chosenQuestions.map((q) => q.id),
      durationMinutes: Math.max(1, durationMinutes),
      topicsIncluded: Array.from(new Set(chosenQuestions.map((q) => q.topic))),
      difficultyMix: mix,
      createdAt: new Date().toISOString(),
    });
  };

  const confirmAndStart = () => {
    if (!pendingConfig) return;
    startExam(pendingConfig);
    setPendingConfig(null);
    navigate('/exam');
  };

  if (inspectResult) {
    return (
      <ResultSummary
        result={inspectResult}
        questionBank={store.questionBank}
        bookmarks={store.bookmarks}
        onToggleBookmark={toggleBookmark}
        onClose={() => setInspectResult(null)}
        closeLabel="Back to Mock Tests"
      />
    );
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <span className="rv-eyebrow">Timed Examination Simulator</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">Mock Tests</h1>
        <p className="text-sm sm:text-base text-[var(--mute)] max-w-2xl">
          Configure full-length, unit-wise, topic-specific, or custom-weighted exams. All tests
          run in the distraction-free Exam Mode engine with automatic submission on timeout.
        </p>
      </header>

      {store.questionBank.length === 0 ? (
        <EmptyState
          eyebrow="No Questions Available"
          title="Import questions before creating a mock test."
          description="Upload a JSON question bank (or load your attached MBAM 0002 papers) to unlock timed mock tests."
          actionLabel="Import Question Bank"
          actionTo="/import"
          icon={<ClipboardCheck className="w-5 h-5" />}
        />
      ) : pendingConfig ? (
        /* Pre-Test Confirmation Screen */
        <section className="relative rv-panel rv-panel--shadow-blue p-6 sm:p-8 max-w-2xl mx-auto space-y-6">
          <Corners />
          <div>
            <span className="rv-eyebrow">Pre-Exam Confirmation</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] mt-1">
              {pendingConfig.title}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--tint)] border border-[var(--line)]">
              <div className="text-[var(--mute)] uppercase">Questions</div>
              <div className="font-display text-2xl font-extrabold text-[var(--blue)] mt-1">
                {pendingConfig.questionIds.length}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--tint)] border border-[var(--line)]">
              <div className="text-[var(--mute)] uppercase">Duration</div>
              <div className="font-display text-2xl font-extrabold text-[var(--ink)] mt-1">
                {pendingConfig.durationMinutes} min
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--tint)] border border-[var(--line)] col-span-2 sm:col-span-1">
              <div className="text-[var(--mute)] uppercase">Topics</div>
              <div className="font-display text-2xl font-extrabold text-[var(--ink)] mt-1">
                {pendingConfig.topicsIncluded.length}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-mono text-xs font-semibold uppercase text-[var(--mute)]">
              Difficulty Distribution
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_DIFFICULTIES.map((d) => {
                const count = pendingConfig.difficultyMix[d];
                if (!count) return null;
                return (
                  <span key={d} className="rv-pill">
                    {d}: <strong>{count}</strong>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--warn-bg)] border-2 border-[var(--warn)] flex items-start gap-3 text-sm text-[var(--ink)]">
            <ShieldAlert className="w-5 h-5 text-[var(--warn)] flex-shrink-0 mt-0.5" />
            <div>
              <strong>Exam Mode Rules:</strong> Answers and explanations remain hidden throughout
              the exam. When the timer reaches 00:00, your responses are automatically submitted and
              locked.
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row flex-wrap justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPendingConfig(null)}
              className="rv-btn rv-btn--ghost w-full sm:w-auto"
            >
              Adjust Configuration
            </button>
            <button
              type="button"
              onClick={confirmAndStart}
              className="rv-btn rv-btn--blue w-full sm:w-auto"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Exam Now</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Builder Panel */}
          <section className="rv-panel rv-panel--shadow-ink p-6 sm:p-7 space-y-6">
            {/* Test Type Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  ['full-length', 'Full-Length Mock'],
                  ['unit', 'Unit-Wise Test'],
                  ['topic', 'Topic-Specific Test'],
                  ['custom', 'Custom Builder'],
                ] as [MockTestMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setBuilderMode(mode)}
                  className={`rv-btn rv-btn--sm ${
                    builderMode === mode ? 'rv-btn--blue' : 'rv-btn--ghost'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Common Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Subject Scope
                </label>
                <select
                  value={selectedSubject}
                  onChange={(e) => {
                    setSelectedSubject(e.target.value);
                    setSelectedUnit('');
                    setSelectedTopics([]);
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
                  Number of Questions (Max {store.questionBank.length})
                </label>
                <input
                  type="number"
                  min={1}
                  max={store.questionBank.length}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Math.max(1, Number(e.target.value) || 1))}
                  className="rv-input"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value) || 1))}
                  className="rv-input"
                />
              </div>
            </div>

            {/* Unit Selector */}
            {builderMode === 'unit' && (
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Select Unit
                </label>
                <select
                  value={selectedUnit || units[0] || ''}
                  onChange={(e) => setSelectedUnit(e.target.value)}
                  className="rv-select"
                >
                  {units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Topic Multi-Select */}
            {(builderMode === 'topic' || builderMode === 'custom') && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[var(--mute)]">
                    Select Topics ({selectedTopics.length || 'All if none selected'})
                  </span>
                  {selectedTopics.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTopics([])}
                      className="font-mono text-xs text-[var(--blue)] hover:underline cursor-pointer"
                    >
                      Clear selection
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableTopics.map((t) => {
                    const active = selectedTopics.includes(t.topic);
                    return (
                      <button
                        key={`${t.subject}-${t.topic}`}
                        type="button"
                        onClick={() => toggleTopic(t.topic)}
                        className={`px-3 py-1.5 rounded-lg border-2 font-mono text-xs font-semibold cursor-pointer ${
                          active
                            ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                            : 'bg-white text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                        }`}
                      >
                        {t.topic} ({t.totalQuestions})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Custom Difficulty Weights */}
            {builderMode === 'custom' && (
              <div className="p-4 rounded-xl bg-[var(--tint)] border border-[var(--line)] space-y-3">
                <div className="font-mono text-xs font-semibold uppercase text-[var(--ink)]">
                  Difficulty Distribution Weights (%)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {ALL_DIFFICULTIES.map((d) => (
                    <div key={d}>
                      <label className="block font-mono text-[11px] text-[var(--mute)] mb-1">
                        {d}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={weights[d]}
                        onChange={(e) =>
                          setWeights((prev) => ({
                            ...prev,
                            [d]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="rv-input"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={prepareConfirmation}
                className="rv-btn rv-btn--blue"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Review Test &amp; Continue</span>
              </button>
            </div>
          </section>

          {/* Year-Wise Previous Year Paper Tests */}
          {pyqPapers.length > 0 && (
            <section className="rv-panel p-6 space-y-4">
              <div>
                <span className="rv-eyebrow">Year-Wise PYQ Exams</span>
                <h2 className="text-2xl font-extrabold text-[var(--ink)] mt-1">
                  Separate Test for Each Previous Year Paper
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {pyqPapers.map((paper) => (
                  <article
                    key={paper.key}
                    className="p-4 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <span className="rv-pill rv-pill--orange">
                        <History className="w-3 h-3" /> {paper.year}
                      </span>
                      <h3 className="font-bold text-base text-[var(--ink)] mt-2">
                        {paper.paperTitle}
                      </h3>
                      <p className="font-mono text-xs text-[var(--mute)] mt-1">
                        {paper.questions.length} Questions · 60 Minutes
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => preparePyqPaperConfirmation(paper)}
                      className="rv-btn rv-btn--blue rv-btn--sm w-full"
                    >
                      Start {paper.year} Test
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Saved Mock Test History */}
          <section className="rv-panel p-6">
            <span className="rv-eyebrow">Saved Results</span>
            <h2 className="text-2xl font-extrabold text-[var(--ink)] mt-1 mb-4">
              Completed Mock Tests ({store.mockResults.length})
            </h2>

            {store.mockResults.length === 0 ? (
              <p className="text-sm text-[var(--mute)]">
                No mock tests completed yet. Configure and submit a test above to store full
                question-by-question analytics.
              </p>
            ) : (
              <div className="rv-board">
                {store.mockResults.map((res) => (
                  <div
                    key={res.id}
                    className="rv-board__row py-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rv-pill">{res.mode}</span>
                        <span className="font-mono text-xs text-[var(--mute)]">
                          {new Date(res.submittedAt).toLocaleString()}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg text-[var(--ink)] mt-1">{res.title}</h3>
                      <div className="flex flex-wrap gap-3 font-mono text-xs text-[var(--mute)] mt-1">
                        <span>
                          Score:{' '}
                          <strong className="text-[var(--ink)]">
                            {res.score}/{res.totalQuestions}
                          </strong>
                        </span>
                        <span>
                          Accuracy: <strong className="text-[var(--blue)]">{res.accuracy}%</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatDuration(res.timeTakenSeconds)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setInspectResult(res)}
                      className="rv-btn rv-btn--tint rv-btn--sm"
                    >
                      <Eye className="w-4 h-4" />
                      <span>View Analysis</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

