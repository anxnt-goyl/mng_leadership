import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronRight, Layers, Play } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { useRevizo } from '../context/RevizoContext';
import { ALL_DIFFICULTIES } from '../utils/analytics';

export function SubjectsPage() {
  const { store, subjectStats, topicStats, startExam } = useRevizo();
  const [expandedSubject, setExpandedSubject] = useState<string | null>(
    () => subjectStats[0]?.subject ?? null
  );
  const navigate = useNavigate();

  const groupedBySubjectUnit = useMemo(() => {
    const map = new Map<string, Map<string, typeof topicStats>>();
    for (const t of topicStats) {
      let unitMap = map.get(t.subject);
      if (!unitMap) {
        unitMap = new Map();
        map.set(t.subject, unitMap);
      }
      const list = unitMap.get(t.unit) ?? [];
      list.push(t);
      unitMap.set(t.unit, list);
    }
    return map;
  }, [topicStats]);

  const launchUnitMock = (subject: string, unit: string) => {
    const unitQuestions = store.questionBank.filter(
      (q) => q.subject === subject && q.unit === unit
    );
    if (unitQuestions.length === 0) return;
    startExam({
      id: `unit_${Date.now()}`,
      title: `${unit} — Unit Test`,
      mode: 'unit',
      questionIds: unitQuestions.map((q) => q.id),
      durationMinutes: Math.max(10, Math.round(unitQuestions.length * 1.2)),
      topicsIncluded: Array.from(new Set(unitQuestions.map((q) => q.topic))),
      difficultyMix: {},
      createdAt: new Date().toISOString(),
    });
    navigate('/exam');
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <span className="rv-eyebrow">Curriculum Hierarchy</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">
          Subjects &amp; Units
        </h1>
        <p className="text-sm sm:text-base text-[var(--mute)] max-w-2xl">
          Browse your imported curriculum organized by Subject → Unit → Topic → Questions.
        </p>
      </header>

      {subjectStats.length === 0 ? (
        <EmptyState
          eyebrow="No Subjects Found"
          title="Import a question bank to organize subjects."
          description="Once you import MCQs, REVIZO automatically builds your Subject → Unit → Topic hierarchy with live completion and accuracy tracking."
          actionLabel="Import Questions"
          actionTo="/import"
          icon={<Layers className="w-5 h-5" />}
        />
      ) : (
        <div className="space-y-6">
          {/* Subject Overview Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {subjectStats.map((sub, idx) => {
              const isOpen = expandedSubject === sub.subject;
              return (
                <article
                  key={sub.subject}
                  className={`rv-panel p-6 flex flex-col justify-between gap-4 transition-all ${
                    isOpen ? 'rv-panel--shadow-blue' : 'rv-panel--hover'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-2xl font-bold text-[var(--blue)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        className={`rv-pill ${
                          sub.status === 'Completed'
                            ? 'rv-pill--ok'
                            : sub.status === 'In Progress'
                              ? 'rv-pill--blue'
                              : ''
                        }`}
                      >
                        {sub.status}
                      </span>
                    </div>

                    <h2 className="text-xl font-extrabold text-[var(--ink)]">{sub.subject}</h2>
                    <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs">
                      <div className="p-2 rounded-lg bg-[var(--tint)]">
                        <div className="text-[var(--mute)]">Topics</div>
                        <div className="font-bold text-[var(--ink)] text-sm">
                          {sub.totalTopics}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[var(--tint)]">
                        <div className="text-[var(--mute)]">Questions</div>
                        <div className="font-bold text-[var(--ink)] text-sm">
                          {sub.totalQuestions}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[var(--tint)]">
                        <div className="text-[var(--mute)]">Accuracy</div>
                        <div className="font-bold text-[var(--blue)] text-sm">
                          {sub.accuracy}%
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between font-mono text-xs text-[var(--mute)] mb-1">
                        <span>Completion</span>
                        <strong className="text-[var(--ink)]">{sub.completionPercent}%</strong>
                      </div>
                      <div className="h-2.5 rounded-full bg-[var(--tint)] border border-[var(--ink)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--blue)]"
                          style={{ width: `${sub.completionPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSubject(isOpen ? null : sub.subject)
                      }
                      className="rv-btn rv-btn--ghost rv-btn--sm flex-1"
                    >
                      {isOpen ? (
                        <>
                          <ChevronDown className="w-4 h-4" /> Hide Units
                        </>
                      ) : (
                        <>
                          <ChevronRight className="w-4 h-4" /> Explore Units
                        </>
                      )}
                    </button>
                    <Link
                      to={`/practice?subject=${encodeURIComponent(sub.subject)}`}
                      className="rv-btn rv-btn--blue rv-btn--sm"
                    >
                      <Play className="w-3.5 h-3.5" /> Practice
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Drilldown for Selected Subject: Unit -> Topic -> Difficulty Counts */}
          {expandedSubject && groupedBySubjectUnit.has(expandedSubject) && (
            <section className="rv-panel rv-panel--shadow-ink p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-[var(--ink)]">
                <div>
                  <span className="rv-eyebrow">Subject Breakdown</span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] mt-1">
                    {expandedSubject}
                  </h2>
                </div>
                <Link
                  to={`/topics?subject=${encodeURIComponent(expandedSubject)}`}
                  className="rv-btn rv-btn--tint rv-btn--sm"
                >
                  Open in Topic Revision <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="space-y-6">
                {Array.from(groupedBySubjectUnit.get(expandedSubject)!.entries()).map(
                  ([unit, topics]) => (
                    <div
                      key={unit}
                      className="rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div>
                          <span className="font-mono text-xs font-semibold uppercase text-[var(--blue)]">
                            Unit
                          </span>
                          <h3 className="text-lg sm:text-xl font-extrabold text-[var(--ink)]">
                            {unit}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => launchUnitMock(expandedSubject, unit)}
                          className="rv-btn rv-btn--ghost rv-btn--sm"
                        >
                          Take Unit Mock Test
                        </button>
                      </div>

                      <div className="rv-board">
                        {topics.map((topic) => (
                          <div
                            key={topic.topic}
                            className="rv-board__row py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-base text-[var(--ink)]">
                                  {topic.topic}
                                </span>
                                <span className="font-mono text-xs text-[var(--mute)]">
                                  ({topic.attemptedQuestions}/{topic.totalQuestions} attempted ·{' '}
                                  {topic.totalAttempts > 0 ? `${topic.accuracy}% acc` : 'No attempts'})
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                                {ALL_DIFFICULTIES.map((diff) => {
                                  const count = topic.countsByDifficulty[diff];
                                  if (!count) return null;
                                  return (
                                    <Link
                                      key={diff}
                                      to={`/practice?subject=${encodeURIComponent(topic.subject)}&topic=${encodeURIComponent(topic.topic)}&difficulty=${encodeURIComponent(diff)}`}
                                      className="px-2 py-0.5 rounded bg-white border border-[var(--line)] hover:border-[var(--ink)] text-[var(--ink)] no-underline"
                                    >
                                      {diff}: <strong>{count}</strong>
                                    </Link>
                                  );
                                })}
                              </div>
                            </div>

                            <Link
                              to={`/practice?subject=${encodeURIComponent(topic.subject)}&topic=${encodeURIComponent(topic.topic)}`}
                              className="rv-btn rv-btn--blue rv-btn--sm self-start lg:self-center"
                            >
                              Revise Topic
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

