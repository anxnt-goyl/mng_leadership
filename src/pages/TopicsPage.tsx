import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, ClipboardCheck, Play, Search } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { useRevizo } from '../context/RevizoContext';
import type { Difficulty } from '../types/revizo';
import { ALL_DIFFICULTIES } from '../utils/analytics';

type DifficultyFilter = 'All' | Difficulty;
type StatusFilter = 'All' | 'Not Started' | 'In Progress' | 'Completed';

export function TopicsPage() {
  const { store, topicStats, startExam } = useRevizo();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [selectedSubject, setSelectedSubject] = useState<string>(
    () => searchParams.get('subject') ?? 'All'
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [query, setQuery] = useState('');

  const subjects = useMemo(
    () => Array.from(new Set(topicStats.map((t) => t.subject))),
    [topicStats]
  );

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return topicStats.filter((t) => {
      if (selectedSubject !== 'All' && t.subject !== selectedSubject) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (
        selectedDifficulty !== 'All' &&
        (t.countsByDifficulty[selectedDifficulty] ?? 0) === 0
      ) {
        return false;
      }
      if (
        q &&
        !t.topic.toLowerCase().includes(q) &&
        !t.unit.toLowerCase().includes(q) &&
        !t.subject.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [topicStats, selectedSubject, statusFilter, selectedDifficulty, query]);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <span className="rv-eyebrow">Topic-Wise Revision</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">
          Topics &amp; Difficulty Explorer
        </h1>
        <p className="text-sm sm:text-base text-[var(--mute)] max-w-2xl">
          Inspect question counts across Easy, Medium, Hard, Super Hard, and Case Study levels for
          every topic and jump directly into targeted practice.
        </p>
      </header>

      {topicStats.length === 0 ? (
        <EmptyState
          eyebrow="No Topics Available"
          title="No syllabus topics found yet."
          description="Import a question bank first. Every topic and difficulty tier will appear here automatically."
          actionLabel="Import Question Bank"
          actionTo="/import"
          icon={<BookOpen className="w-5 h-5" />}
        />
      ) : (
        <>
          {/* Filter Controls */}
          <section className="rv-panel p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Search Topic or Unit
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[var(--mute)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="e.g. Perception, Motivation..."
                    className="rv-input pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
                  Subject
                </label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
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
                  Revision Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                  className="rv-select"
                >
                  <option value="All">All Statuses</option>
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            {/* Difficulty Filter Strip */}
            <div className="pt-2 border-t border-[var(--line)] flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[var(--mute)] mr-1">
                DIFFICULTY FILTER:
              </span>
              {(['All', ...ALL_DIFFICULTIES] as DifficultyFilter[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff)}
                  className={`rv-btn rv-btn--sm ${
                    selectedDifficulty === diff ? 'rv-btn--blue' : 'rv-btn--ghost'
                  }`}
                >
                  {diff === 'All' ? 'All Questions' : diff}
                </button>
              ))}
            </div>
          </section>

          {/* Topics Grid */}
          {filteredTopics.length === 0 ? (
            <div className="rv-panel p-8 text-center text-sm text-[var(--mute)]">
              No topics match your current filter combination.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredTopics.map((topic) => {
                const practiceUrl =
                  selectedDifficulty === 'All'
                    ? `/practice?subject=${encodeURIComponent(topic.subject)}&topic=${encodeURIComponent(topic.topic)}`
                    : `/practice?subject=${encodeURIComponent(topic.subject)}&topic=${encodeURIComponent(topic.topic)}&difficulty=${encodeURIComponent(selectedDifficulty)}`;

                return (
                  <article
                    key={`${topic.subject}-${topic.unit}-${topic.topic}`}
                    className="rv-panel rv-panel--hover p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="font-mono text-xs text-[var(--mute)]">
                          {topic.subject} / {topic.unit}
                        </div>
                        <span
                          className={`rv-pill flex-shrink-0 ${
                            topic.status === 'Completed'
                              ? 'rv-pill--ok'
                              : topic.status === 'In Progress'
                                ? 'rv-pill--blue'
                                : ''
                          }`}
                        >
                          {topic.status}
                        </span>
                      </div>

                      <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--ink)]">
                        {topic.topic}
                      </h2>

                      {/* Stats bar */}
                      <div className="grid grid-cols-3 gap-2 my-4 font-mono text-xs">
                        <div className="p-2.5 rounded-lg bg-[var(--tint)]">
                          <div className="text-[var(--mute)]">Total Qs</div>
                          <div className="font-bold text-base text-[var(--ink)]">
                            {topic.totalQuestions}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[var(--tint)]">
                          <div className="text-[var(--mute)]">Attempted</div>
                          <div className="font-bold text-base text-[var(--ink)]">
                            {topic.attemptedQuestions}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[var(--tint)]">
                          <div className="text-[var(--mute)]">Accuracy</div>
                          <div className="font-bold text-base text-[var(--blue)]">
                            {topic.totalAttempts > 0 ? `${topic.accuracy}%` : '—'}
                          </div>
                        </div>
                      </div>

                      {/* Difficulty breakdown with direct click-to-practice */}
                      <div className="space-y-1.5">
                        <div className="font-mono text-[11px] font-semibold uppercase text-[var(--mute)]">
                          Questions by Difficulty (click to practice)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_DIFFICULTIES.map((diff) => {
                            const count = topic.countsByDifficulty[diff];
                            return (
                              <Link
                                key={diff}
                                to={
                                  count > 0
                                    ? `/practice?subject=${encodeURIComponent(topic.subject)}&topic=${encodeURIComponent(topic.topic)}&difficulty=${encodeURIComponent(diff)}`
                                    : '#'
                                }
                                aria-disabled={count === 0}
                                onClick={(e) => {
                                  if (count === 0) e.preventDefault();
                                }}
                                className={`px-2.5 py-1 rounded-lg border font-mono text-xs no-underline ${
                                  count > 0
                                    ? 'bg-white border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--blue)] hover:text-white'
                                    : 'bg-[var(--paper)] border-[var(--line)] text-[var(--mute)] opacity-50 cursor-not-allowed'
                                }`}
                              >
                                {diff}: <strong>{count}</strong>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <span className="font-mono text-xs text-[var(--mute)]">
                        {topic.completionPercent}% done · {topic.pyqCount} PYQs
                      </span>
                      <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => {
                            const qs = store.questionBank.filter(
                              (q) =>
                                q.subject === topic.subject &&
                                q.topic === topic.topic &&
                                (selectedDifficulty === 'All' ||
                                  q.difficulty === selectedDifficulty)
                            );
                            if (qs.length === 0) return;
                            startExam({
                              id: `topic_test_${Date.now()}`,
                              title: `${topic.topic}${selectedDifficulty === 'All' ? '' : ` (${selectedDifficulty})`} — Topic Test`,
                              mode: 'topic',
                              questionIds: qs.map((q) => q.id),
                              durationMinutes: Math.max(10, Math.round(qs.length * 1.2)),
                              topicsIncluded: [topic.topic],
                              difficultyMix: {},
                              createdAt: new Date().toISOString(),
                            });
                            navigate('/exam');
                          }}
                          className="rv-btn rv-btn--ghost rv-btn--sm flex-1 sm:flex-none"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>Topic Test</span>
                        </button>
                        <Link
                          to={practiceUrl}
                          className="rv-btn rv-btn--blue rv-btn--sm flex-1 sm:flex-none"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>
                            Practice {selectedDifficulty === 'All' ? 'Topic' : selectedDifficulty}
                          </span>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

