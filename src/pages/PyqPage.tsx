import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, History, Play, XCircle } from 'lucide-react';
import { BookmarkButton } from '../components/BookmarkButton';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { EmptyState } from '../components/EmptyState';
import { useRevizo } from '../context/RevizoContext';
import type { Difficulty } from '../types/revizo';
import { ALL_DIFFICULTIES, groupPyqPapers } from '../utils/analytics';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function PyqPage() {
  const { store, recordAttempt, toggleBookmark, startExam } = useRevizo();
  const navigate = useNavigate();

  const pyqPool = useMemo(
    () => store.questionBank.filter((q) => q.isPYQ),
    [store.questionBank]
  );

  const [subject, setSubject] = useState('All');
  const [unit, setUnit] = useState('All');
  const [topic, setTopic] = useState('All');
  const [year, setYear] = useState('All');
  const [difficulty, setDifficulty] = useState<'All' | Difficulty>('All');
  const [viewTab, setViewTab] = useState<'papers' | 'questions'>('papers');

  // Inline quick-solve state per PYQ card (answer never shown until submitted!)
  const [selectedMap, setSelectedMap] = useState<Record<string, number | null>>({});
  const [submittedMap, setSubmittedMap] = useState<Record<string, boolean>>({});

  const subjects = useMemo(
    () => Array.from(new Set(pyqPool.map((q) => q.subject))).sort(),
    [pyqPool]
  );

  const units = useMemo(() => {
    const src = subject === 'All' ? pyqPool : pyqPool.filter((q) => q.subject === subject);
    return Array.from(new Set(src.map((q) => q.unit))).sort();
  }, [pyqPool, subject]);

  const topics = useMemo(() => {
    const src = pyqPool.filter(
      (q) => (subject === 'All' || q.subject === subject) && (unit === 'All' || q.unit === unit)
    );
    return Array.from(new Set(src.map((q) => q.topic))).sort();
  }, [pyqPool, subject, unit]);

  const years = useMemo(
    () =>
      Array.from(
        new Set(
          pyqPool
            .map((q) => (q.year !== null && q.year !== undefined ? String(q.year) : ''))
            .filter(Boolean)
        )
      ).sort((a, b) => b.localeCompare(a)),
    [pyqPool]
  );

  const filteredPyqs = useMemo(() => {
    return pyqPool.filter((q) => {
      if (subject !== 'All' && q.subject !== subject) return false;
      if (unit !== 'All' && q.unit !== unit) return false;
      if (topic !== 'All' && q.topic !== topic) return false;
      if (year !== 'All' && String(q.year ?? '') !== year) return false;
      if (difficulty !== 'All' && q.difficulty !== difficulty) return false;
      return true;
    });
  }, [pyqPool, subject, unit, topic, year, difficulty]);

  const papers = useMemo(() => groupPyqPapers(filteredPyqs), [filteredPyqs]);
  const bookmarkSet = useMemo(() => new Set(store.bookmarks), [store.bookmarks]);

  const launchPaperExam = (paperTitle: string, questionIds: string[]) => {
    startExam({
      id: `pyq_paper_${Date.now()}`,
      title: `PYQ Paper: ${paperTitle}`,
      mode: 'pyq-paper',
      questionIds,
      durationMinutes: 60,
      topicsIncluded: Array.from(
        new Set(
          pyqPool
            .filter((q) => questionIds.includes(q.id))
            .map((q) => q.topic)
        )
      ),
      difficultyMix: {},
      createdAt: new Date().toISOString(),
    });
    navigate('/exam');
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="rv-eyebrow">Verified Past Examinations</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">
            Previous Year Questions
          </h1>
          <p className="text-sm sm:text-base text-[var(--mute)] max-w-2xl">
            Only questions explicitly tagged as PYQs (`isPYQ: true`) appear here with their exam
            year and paper metadata. Attempt full papers in Exam Mode or practice individually.
          </p>
        </div>

        {filteredPyqs.length > 0 && (
          <Link
            to={`/practice?mode=pyq&subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}&difficulty=${encodeURIComponent(difficulty)}&year=${encodeURIComponent(year)}`}
            className="rv-btn rv-btn--blue"
          >
            <Play className="w-4 h-4" />
            <span>Practice Filtered PYQs ({filteredPyqs.length})</span>
          </Link>
        )}
      </header>

      {pyqPool.length === 0 ? (
        <EmptyState
          eyebrow="No PYQs Imported"
          title="No Previous Year Questions found in your bank."
          description="Import questions marked with isPYQ: true and a valid year (or load the attached MBAM 0002 PYQ papers on the Import page)."
          actionLabel="Import PYQ Bank"
          actionTo="/import"
          icon={<History className="w-5 h-5" />}
        />
      ) : (
        <>
          {/* Filters */}
          <section className="rv-panel p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Subject
                </label>
                <select
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setUnit('All');
                    setTopic('All');
                  }}
                  className="rv-select"
                >
                  <option value="All">All Subjects</option>
                  {subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Unit
                </label>
                <select
                  value={unit}
                  onChange={(e) => {
                    setUnit(e.target.value);
                    setTopic('All');
                  }}
                  className="rv-select"
                >
                  <option value="All">All Units</option>
                  {units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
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
                  Exam Year
                </label>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="rv-select"
                >
                  <option value="All">All Years</option>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as 'All' | Difficulty)}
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

            <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setViewTab('papers')}
                  className={`rv-btn rv-btn--sm ${
                    viewTab === 'papers' ? 'rv-btn--blue' : 'rv-btn--ghost'
                  }`}
                >
                  Complete PYQ Papers ({papers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab('questions')}
                  className={`rv-btn rv-btn--sm ${
                    viewTab === 'questions' ? 'rv-btn--blue' : 'rv-btn--ghost'
                  }`}
                >
                  Individual PYQs ({filteredPyqs.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSubject('All');
                  setUnit('All');
                  setTopic('All');
                  setYear('All');
                  setDifficulty('All');
                }}
                className="font-mono text-xs font-semibold text-[var(--blue)] hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          </section>

          {/* Tab 1: Complete PYQ Papers */}
          {viewTab === 'papers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {papers.map((paper, idx) => (
                <article
                  key={paper.key}
                  className="rv-panel rv-panel--hover p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-2xl font-bold text-[var(--blue)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="rv-pill rv-pill--orange">
                        <History className="w-3 h-3" />
                        PYQ · {paper.year}
                      </span>
                    </div>

                    <h2 className="text-xl font-extrabold text-[var(--ink)]">
                      {paper.paperTitle}
                    </h2>
                    <p className="font-mono text-xs text-[var(--mute)] mt-1">
                      {paper.subject} · {paper.questions.length} Questions · Exam duration: 60 mins
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {paper.difficulties.map((d) => (
                        <DifficultyBadge key={d} difficulty={d} />
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--line)] flex flex-col sm:flex-row flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        launchPaperExam(
                          paper.paperTitle,
                          paper.questions.map((q) => q.id)
                        )
                      }
                      className="rv-btn rv-btn--blue rv-btn--sm w-full sm:w-auto"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      <span>Start {paper.year} Test (60 min)</span>
                    </button>
                    <Link
                      to={`/practice?mode=pyq&subject=${encodeURIComponent(paper.subject)}&year=${encodeURIComponent(paper.year)}&paperTitle=${encodeURIComponent(paper.paperTitle)}`}
                      className="rv-btn rv-btn--ghost rv-btn--sm w-full sm:w-auto"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Practice Mode</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Tab 2: Individual PYQs with Submit-to-Reveal */}
          {viewTab === 'questions' && (
            <div className="space-y-4">
              {filteredPyqs.length === 0 ? (
                <div className="rv-panel p-8 text-center text-sm text-[var(--mute)]">
                  No PYQs match the selected filters.
                </div>
              ) : (
                filteredPyqs.map((q, idx) => {
                  const selected = selectedMap[q.id] ?? null;
                  const isSubmitted = Boolean(submittedMap[q.id]);
                  const isCorrect = selected === q.correctAnswer;

                  return (
                    <article key={q.id} className="rv-panel p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--line)]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--ink)] text-white">
                            #{idx + 1}
                          </span>
                          <span className="rv-pill rv-pill--orange">
                            <History className="w-3 h-3" />
                            PYQ · {q.year ?? 'Year N/A'}
                          </span>
                          <DifficultyBadge difficulty={q.difficulty} />
                          <span className="font-mono text-xs font-semibold text-[var(--blue)]">
                            {q.topic}
                          </span>
                          {q.paperTitle && (
                            <span className="font-mono text-[11px] text-[var(--mute)]">
                              ({q.paperTitle})
                            </span>
                          )}
                        </div>
                        <BookmarkButton
                          compact
                          bookmarked={bookmarkSet.has(q.id)}
                          onToggle={() => toggleBookmark(q.id)}
                        />
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-[var(--ink)] mb-4">
                        {q.question}
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                        {q.options.map((opt, oIdx) => {
                          const isPicked = selected === oIdx;
                          const isAns = oIdx === q.correctAnswer;
                          let cls = 'bg-white border-[var(--line)] hover:border-[var(--ink)]';
                          if (isSubmitted) {
                            if (isAns) cls = 'bg-[var(--ok-bg)] border-[var(--ok)]';
                            else if (isPicked) cls = 'bg-[var(--err-bg)] border-[var(--err)]';
                          } else if (isPicked) {
                            cls = 'bg-[var(--blue-soft)] border-[var(--blue)]';
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={isSubmitted}
                              onClick={() =>
                                setSelectedMap((prev) => ({ ...prev, [q.id]: oIdx }))
                              }
                              className={`p-3 rounded-lg border-2 text-left text-sm flex items-start gap-2 cursor-pointer disabled:cursor-default ${cls}`}
                            >
                              <span className="font-mono text-xs font-bold pt-0.5">
                                {LETTERS[oIdx]}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {!isSubmitted ? (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={selected === null}
                            onClick={() => {
                              if (selected === null) return;
                              recordAttempt(q.id, selected, 'pyq');
                              setSubmittedMap((prev) => ({ ...prev, [q.id]: true }));
                            }}
                            className="rv-btn rv-btn--blue rv-btn--sm"
                          >
                            Submit &amp; Check Answer
                          </button>
                        </div>
                      ) : (
                        <div
                          className={`p-3.5 rounded-lg border-2 text-sm ${
                            isCorrect
                              ? 'bg-[var(--ok-bg)] border-[var(--ok)]'
                              : 'bg-[var(--err-bg)] border-[var(--err)]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold mb-1">
                            {isCorrect ? (
                              <CheckCircle2 className="w-4 h-4 text-[var(--ok)]" />
                            ) : (
                              <XCircle className="w-4 h-4 text-[var(--err)]" />
                            )}
                            <span>
                              {isCorrect
                                ? 'Correct!'
                                : `Incorrect — Answer is ${LETTERS[q.correctAnswer]}`}
                            </span>
                          </div>
                          <p className="text-[var(--ink)]">{q.explanation}</p>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

