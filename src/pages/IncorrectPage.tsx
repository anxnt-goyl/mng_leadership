import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info, Play, TrendingUp, XCircle } from 'lucide-react';
import { BookmarkButton } from '../components/BookmarkButton';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { EmptyState } from '../components/EmptyState';
import { useRevizo } from '../context/RevizoContext';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function IncorrectPage() {
  const { store, recordAttempt, toggleBookmark } = useRevizo();
  const [tab, setTab] = useState<'active' | 'improved'>('active');
  const [subject, setSubject] = useState('All');
  const [topic, setTopic] = useState('All');
  const [selectedMap, setSelectedMap] = useState<Record<string, number | null>>({});
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});

  const activeIncorrect = useMemo(
    () =>
      store.questionBank.filter(
        (q) => store.questionProgress[q.id]?.inIncorrectBank || Boolean(revealedMap[q.id])
      ),
    [store.questionBank, store.questionProgress, revealedMap]
  );

  const activeUnresolvedCount = useMemo(
    () => store.questionBank.filter((q) => store.questionProgress[q.id]?.inIncorrectBank).length,
    [store.questionBank, store.questionProgress]
  );

  const improvedQuestions = useMemo(
    () =>
      store.questionBank.filter((q) => {
        const p = store.questionProgress[q.id];
        return p && p.previouslyIncorrect && !p.inIncorrectBank;
      }),
    [store.questionBank, store.questionProgress]
  );

  const currentPool = tab === 'active' ? activeIncorrect : improvedQuestions;

  const subjects = useMemo(
    () => Array.from(new Set(currentPool.map((q) => q.subject))).sort(),
    [currentPool]
  );

  const topics = useMemo(() => {
    const src =
      subject === 'All' ? currentPool : currentPool.filter((q) => q.subject === subject);
    return Array.from(new Set(src.map((q) => q.topic))).sort();
  }, [currentPool, subject]);

  const filtered = useMemo(() => {
    return currentPool.filter((q) => {
      if (subject !== 'All' && q.subject !== subject) return false;
      if (topic !== 'All' && q.topic !== topic) return false;
      return true;
    });
  }, [currentPool, subject, topic]);

  const bookmarkSet = useMemo(() => new Set(store.bookmarks), [store.bookmarks]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="rv-eyebrow">Mistake Recovery</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">
            Incorrect Questions
          </h1>
          <p className="text-sm sm:text-base text-[var(--mute)] max-w-2xl">
            Every wrong answer is captured automatically. Reattempt questions here to verify you
            have fixed the underlying concept.
          </p>
        </div>

        {activeUnresolvedCount > 0 && (
          <Link
            to={`/practice?mode=incorrect&subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}`}
            className="rv-btn rv-btn--blue"
          >
            <Play className="w-4 h-4" />
            <span>Reattempt Incorrect ({activeUnresolvedCount})</span>
          </Link>
        )}
      </header>

      {/* Clear Review Rule Banner */}
      <div className="p-4 rounded-xl bg-[var(--tint)] border-l-6 border-[var(--orange)] border-y border-r border-[var(--line)] flex items-start gap-3 text-sm text-[var(--ink)]">
        <Info className="w-5 h-5 text-[var(--blue)] flex-shrink-0 mt-0.5" />
        <div>
          <strong>Clear Review Rule:</strong> A question stays in <em>Needs Review</em> whenever
          your latest attempt was incorrect. Answering it correctly on reattempt automatically
          moves it to <em>Improved &amp; Cleared</em> so you can track genuine mastery.
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setTab('active');
            setRevealedMap({});
            setSubject('All');
            setTopic('All');
          }}
          className={`rv-btn rv-btn--sm ${tab === 'active' ? 'rv-btn--blue' : 'rv-btn--ghost'}`}
        >
          <AlertCircle className="w-4 h-4" />
          <span>Needs Review ({activeUnresolvedCount})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('improved');
            setRevealedMap({});
            setSubject('All');
            setTopic('All');
          }}
          className={`rv-btn rv-btn--sm ${tab === 'improved' ? 'rv-btn--blue' : 'rv-btn--ghost'}`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Improved &amp; Cleared ({improvedQuestions.length})</span>
        </button>
      </div>

      {currentPool.length === 0 ? (
        <EmptyState
          eyebrow={tab === 'active' ? 'Clean Slate' : 'No Improved Questions Yet'}
          title={
            tab === 'active'
              ? 'No unresolved incorrect questions.'
              : 'No cleared mistakes recorded yet.'
          }
          description={
            tab === 'active'
              ? 'Any question answered incorrectly in Practice, PYQs, or Mock Tests will appear here automatically for targeted reattempt.'
              : 'Once you reattempt an incorrect question and answer it correctly, it moves here so you can track improvement.'
          }
          actionLabel="Practice Questions"
          actionTo="/practice"
          icon={<AlertCircle className="w-5 h-5" />}
        />
      ) : (
        <>
          <section className="rv-panel p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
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
          </section>

          <div className="space-y-4">
            {filtered.map((q) => {
              const prog = store.questionProgress[q.id];
              const selected = selectedMap[q.id] ?? null;
              const isRevealed = Boolean(revealedMap[q.id]);
              const isCorrect = selected === q.correctAnswer;

              return (
                <article key={q.id} className="rv-panel p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--line)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <DifficultyBadge difficulty={q.difficulty} />
                      <span className="font-mono text-xs font-semibold text-[var(--blue)]">
                        {q.topic}
                      </span>
                      {prog && (
                        <span className="font-mono text-xs text-[var(--mute)]">
                          Attempts: {prog.attempts} ({prog.correctCount} right /{' '}
                          {prog.incorrectCount} wrong)
                        </span>
                      )}
                    </div>
                    <BookmarkButton
                      compact
                      bookmarked={bookmarkSet.has(q.id)}
                      onToggle={() => toggleBookmark(q.id)}
                    />
                  </div>

                  {/* Previous attempt history strip */}
                  {prog && prog.attemptHistory.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-3 font-mono text-[11px]">
                      <span className="text-[var(--mute)] mr-1">History:</span>
                      {prog.attemptHistory.slice(-5).map((entry, idx) => (
                        <span
                          key={idx}
                          className={`px-2 py-0.5 rounded border ${
                            entry.isCorrect
                              ? 'bg-[var(--ok-bg)] border-[var(--ok)] text-[var(--ok)]'
                              : 'bg-[var(--err-bg)] border-[var(--err)] text-[var(--err)]'
                          }`}
                        >
                          {entry.selectedOption !== null
                            ? LETTERS[entry.selectedOption]
                            : '-'}{' '}
                          ({entry.isCorrect ? 'OK' : 'X'})
                        </span>
                      ))}
                    </div>
                  )}

                  <h3 className="text-base sm:text-lg font-bold text-[var(--ink)] mb-4">
                    {q.question}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                    {q.options.map((opt, oIdx) => {
                      const isPicked = selected === oIdx;
                      const isAns = oIdx === q.correctAnswer;
                      let cls = 'bg-white border-[var(--line)] hover:border-[var(--ink)]';
                      if (isRevealed) {
                        if (isAns) cls = 'bg-[var(--ok-bg)] border-[var(--ok)]';
                        else if (isPicked) cls = 'bg-[var(--err-bg)] border-[var(--err)]';
                      } else if (isPicked) {
                        cls = 'bg-[var(--blue-soft)] border-[var(--blue)]';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={isRevealed}
                          onClick={() => setSelectedMap((p) => ({ ...p, [q.id]: oIdx }))}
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

                  {!isRevealed ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={selected === null}
                        onClick={() => {
                          if (selected === null) return;
                          recordAttempt(q.id, selected, 'incorrect');
                          setRevealedMap((p) => ({ ...p, [q.id]: true }));
                        }}
                        className="rv-btn rv-btn--blue rv-btn--sm"
                      >
                        Submit Reattempt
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
                            ? 'Cleared! Moved to Improved & Cleared.'
                            : `Still Incorrect — Correct option is ${LETTERS[q.correctAnswer]}`}
                        </span>
                      </div>
                      <p className="text-[var(--ink)]">{q.explanation}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

