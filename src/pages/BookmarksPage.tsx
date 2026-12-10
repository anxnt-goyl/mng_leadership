import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, Play, Trash2, XCircle } from 'lucide-react';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { EmptyState } from '../components/EmptyState';
import { useRevizo } from '../context/RevizoContext';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function BookmarksPage() {
  const { store, toggleBookmark, recordAttempt } = useRevizo();
  const [subject, setSubject] = useState('All');
  const [topic, setTopic] = useState('All');
  const [selectedMap, setSelectedMap] = useState<Record<string, number | null>>({});
  const [submittedMap, setSubmittedMap] = useState<Record<string, boolean>>({});

  const bookmarkedQuestions = useMemo(() => {
    const idSet = new Set(store.bookmarks);
    return store.questionBank.filter((q) => idSet.has(q.id));
  }, [store.questionBank, store.bookmarks]);

  const subjects = useMemo(
    () => Array.from(new Set(bookmarkedQuestions.map((q) => q.subject))).sort(),
    [bookmarkedQuestions]
  );

  const topics = useMemo(() => {
    const src =
      subject === 'All'
        ? bookmarkedQuestions
        : bookmarkedQuestions.filter((q) => q.subject === subject);
    return Array.from(new Set(src.map((q) => q.topic))).sort();
  }, [bookmarkedQuestions, subject]);

  const filtered = useMemo(() => {
    return bookmarkedQuestions.filter((q) => {
      if (subject !== 'All' && q.subject !== subject) return false;
      if (topic !== 'All' && q.topic !== topic) return false;
      return true;
    });
  }, [bookmarkedQuestions, subject, topic]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="rv-eyebrow">Saved Collection</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">
            Bookmarked Questions
          </h1>
          <p className="text-sm sm:text-base text-[var(--mute)] max-w-2xl">
            High-yield concepts, tricky PYQs, and flagged questions saved for rapid last-minute
            revision.
          </p>
        </div>

        {filtered.length > 0 && (
          <Link
            to={`/practice?mode=bookmarks&subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}`}
            className="rv-btn rv-btn--blue"
          >
            <Play className="w-4 h-4" />
            <span>Practice Bookmarked ({filtered.length})</span>
          </Link>
        )}
      </header>

      {bookmarkedQuestions.length === 0 ? (
        <EmptyState
          eyebrow="No Bookmarks Yet"
          title="You haven’t bookmarked any questions."
          description="Use the Bookmark button (or press B) inside Practice Mode, PYQs, or Exam Analysis to save important questions here."
          actionLabel="Start Practicing"
          actionTo="/practice"
          icon={<Bookmark className="w-5 h-5" />}
        />
      ) : (
        <>
          <section className="rv-panel p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                Filter by Subject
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
                Filter by Topic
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
              const selected = selectedMap[q.id] ?? null;
              const isSubmitted = Boolean(submittedMap[q.id]);
              const isCorrect = selected === q.correctAnswer;

              return (
                <article key={q.id} className="rv-panel p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--line)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <DifficultyBadge difficulty={q.difficulty} />
                      <span className="font-mono text-xs font-semibold text-[var(--blue)]">
                        {q.subject} · {q.topic}
                      </span>
                      {q.isPYQ && (
                        <span className="rv-pill rv-pill--orange">
                          PYQ {q.year ?? ''}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleBookmark(q.id)}
                      className="rv-btn rv-btn--danger rv-btn--sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  {q.casePassage && (
                    <p className="text-sm bg-[var(--tint)] p-3 rounded-lg border-l-4 border-[var(--blue)] mb-3">
                      {q.casePassage}
                    </p>
                  )}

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

                  {!isSubmitted ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={selected === null}
                        onClick={() => {
                          if (selected === null) return;
                          recordAttempt(q.id, selected, 'bookmarks');
                          setSubmittedMap((p) => ({ ...p, [q.id]: true }));
                        }}
                        className="rv-btn rv-btn--blue rv-btn--sm"
                      >
                        Submit Answer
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
                            : `Incorrect — Correct option is ${LETTERS[q.correctAnswer]}`}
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

