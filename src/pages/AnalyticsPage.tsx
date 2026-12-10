import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Award, BarChart3, RefreshCw } from 'lucide-react';
import { HorizontalBarChart, TrendColumnChart } from '../components/AnalyticsChart';
import { EmptyState } from '../components/EmptyState';
import { formatDuration } from '../components/ResultSummary';
import { useRevizo } from '../context/RevizoContext';
import {
  computeDailyProgress,
  computeDifficultyPerformance,
  computeTopicRecommendations,
} from '../utils/analytics';

export function AnalyticsPage() {
  const { store, summary, subjectStats, topicStats } = useRevizo();

  const difficultyPerf = useMemo(
    () => computeDifficultyPerformance(store.questionBank, store.questionProgress),
    [store.questionBank, store.questionProgress]
  );

  const dailyPoints = useMemo(
    () => computeDailyProgress(store.attemptHistory, 10),
    [store.attemptHistory]
  );

  const recommendations = useMemo(
    () => computeTopicRecommendations(topicStats),
    [topicStats]
  );

  const subjectChartData = useMemo(
    () =>
      subjectStats
        .filter((s) => s.attemptedQuestions > 0)
        .map((s) => ({
          label: s.subject,
          value: s.accuracy,
          meta: `${s.attemptedQuestions}/${s.totalQuestions} Qs`,
          accent: (s.accuracy >= 75 ? 'ok' : s.accuracy < 55 ? 'err' : 'blue') as
            | 'ok'
            | 'err'
            | 'blue',
        })),
    [subjectStats]
  );

  const difficultyChartData = useMemo(
    () =>
      difficultyPerf
        .filter((d) => d.totalQuestions > 0)
        .map((d) => ({
          label: d.difficulty,
          value: d.accuracy,
          meta: `${d.correctAttempts}/${d.totalAttempts} attempts`,
          accent: (d.accuracy >= 75 ? 'ok' : d.totalAttempts > 0 && d.accuracy < 55 ? 'err' : 'orange') as
            | 'ok'
            | 'err'
            | 'orange',
        })),
    [difficultyPerf]
  );

  const mockTrendPoints = useMemo(
    () =>
      [...store.mockResults]
        .slice(0, 8)
        .reverse()
        .map((m, idx) => ({
          label: `#${idx + 1}`,
          value: m.accuracy,
          sublabel: m.title,
        })),
    [store.mockResults]
  );

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <span className="rv-eyebrow">Real-Data Diagnostics</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">
          Performance Analytics
        </h1>
        <p className="text-sm sm:text-base text-[var(--mute)] max-w-2xl">
          Every chart and recommendation below is computed strictly from your recorded attempts,
          mock tests, and revision flags.
        </p>
      </header>

      {store.attemptHistory.length === 0 && store.mockResults.length === 0 ? (
        <EmptyState
          eyebrow="Awaiting Activity"
          title="No performance data recorded yet."
          description="Solve practice questions, attempt PYQs, or finish a Mock Test to unlock accuracy breakdowns, weak-topic detection, and progress trends."
          actionLabel="Start MCQ Practice"
          actionTo="/practice"
          secondaryLabel="Configure Mock Test"
          secondaryTo="/mock-tests"
          icon={<BarChart3 className="w-5 h-5" />}
        />
      ) : (
        <>
          {/* Top KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rv-panel p-5">
              <div className="font-mono text-xs uppercase text-[var(--mute)]">Total Attempts</div>
              <div className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--ink)] mt-1">
                {summary.totalAttempts}
              </div>
              <div className="font-mono text-xs text-[var(--mute)] mt-1">
                {summary.attemptedQuestions} unique Qs covered
              </div>
            </div>

            <div className="rv-panel p-5 bg-[var(--ok-bg)] border-[var(--ok)]">
              <div className="font-mono text-xs uppercase text-[var(--ok)]">Correct</div>
              <div className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--ok)] mt-1">
                {summary.totalCorrectAttempts}
              </div>
            </div>

            <div className="rv-panel p-5 bg-[var(--err-bg)] border-[var(--err)]">
              <div className="font-mono text-xs uppercase text-[var(--err)]">Incorrect</div>
              <div className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--err)] mt-1">
                {summary.totalIncorrectAttempts}
              </div>
            </div>

            <div className="rv-panel p-5 bg-[var(--ink)] text-white">
              <div className="font-mono text-xs uppercase text-[var(--on-ink)]">
                Overall Accuracy
              </div>
              <div className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--orange)] mt-1">
                {summary.accuracy}%
              </div>
            </div>
          </section>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HorizontalBarChart
              eyebrow="Subject Accuracy"
              title="Accuracy by Subject"
              data={subjectChartData}
            />
            <HorizontalBarChart
              eyebrow="Difficulty Breakdown"
              title="Performance by Difficulty"
              data={difficultyChartData}
            />
            <TrendColumnChart
              eyebrow="Daily Trend"
              title="Recent Practice Accuracy"
              points={dailyPoints.map((d) => ({
                label: d.label,
                value: d.accuracy,
                sublabel: `${d.correct}/${d.attempts}`,
              }))}
            />
            <TrendColumnChart
              eyebrow="Mock Tests"
              title="Mock Test Accuracy Over Time"
              points={mockTrendPoints}
              emptyMessage="Complete mock tests to chart score progression."
            />
          </div>

          {/* Recommendations: Strong, Weak, Needs Revision */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="rv-panel p-6 space-y-3">
              <div className="flex items-center gap-2 text-[var(--ok)] font-mono text-xs font-bold uppercase">
                <Award className="w-4 h-4" />
                <span>Strong Topics (≥75%)</span>
              </div>
              {recommendations.strongTopics.length === 0 ? (
                <p className="text-sm text-[var(--mute)]">
                  Attempt at least 3 questions per topic with ≥75% accuracy to qualify.
                </p>
              ) : (
                <ul className="space-y-2">
                  {recommendations.strongTopics.slice(0, 6).map((t) => (
                    <li
                      key={`${t.subject}-${t.topic}`}
                      className="flex items-center justify-between text-sm p-2.5 rounded-lg bg-[var(--ok-bg)] border border-[var(--ok)]/40"
                    >
                      <span className="font-bold text-[var(--ink)] truncate pr-2">{t.topic}</span>
                      <span className="font-mono text-xs font-bold text-[var(--ok)]">
                        {t.accuracy}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rv-panel p-6 space-y-3">
              <div className="flex items-center gap-2 text-[var(--err)] font-mono text-xs font-bold uppercase">
                <AlertTriangle className="w-4 h-4" />
                <span>Weak Topics (&lt;60%)</span>
              </div>
              {recommendations.weakTopics.length === 0 ? (
                <p className="text-sm text-[var(--mute)]">
                  No weak topics detected from current attempts.
                </p>
              ) : (
                <ul className="space-y-2">
                  {recommendations.weakTopics.slice(0, 6).map((t) => (
                    <li
                      key={`${t.subject}-${t.topic}`}
                      className="flex items-center justify-between gap-2 text-sm p-2.5 rounded-lg bg-[var(--err-bg)] border border-[var(--err)]/40"
                    >
                      <span className="font-bold text-[var(--ink)] truncate">{t.topic}</span>
                      <Link
                        to={`/practice?subject=${encodeURIComponent(t.subject)}&topic=${encodeURIComponent(t.topic)}`}
                        className="font-mono text-xs font-bold text-[var(--err)] hover:underline flex-shrink-0"
                      >
                        {t.accuracy}% · Fix
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rv-panel p-6 space-y-3">
              <div className="flex items-center gap-2 text-[var(--blue)] font-mono text-xs font-bold uppercase">
                <RefreshCw className="w-4 h-4" />
                <span>Topics Needing Revision</span>
              </div>
              {recommendations.needsRevisionTopics.length === 0 ? (
                <p className="text-sm text-[var(--mute)]">All topics are cleanly revised!</p>
              ) : (
                <ul className="space-y-2">
                  {recommendations.needsRevisionTopics.slice(0, 6).map((t) => (
                    <li
                      key={`${t.subject}-${t.topic}`}
                      className="flex items-center justify-between gap-2 text-sm p-2.5 rounded-lg bg-[var(--tint)] border border-[var(--line)]"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--ink)] truncate">{t.topic}</div>
                        <div className="font-mono text-[11px] text-[var(--mute)]">
                          {t.completionPercent}% done
                          {t.markedForRevisionCount > 0
                            ? ` · ${t.markedForRevisionCount} flagged`
                            : ''}
                        </div>
                      </div>
                      <Link
                        to={`/practice?subject=${encodeURIComponent(t.subject)}&topic=${encodeURIComponent(t.topic)}`}
                        className="rv-btn rv-btn--tint rv-btn--sm"
                      >
                        Revise
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Topic-wise Accuracy Table (Cards on Phone, Table on Tablet/Desktop) */}
          <section className="rv-panel p-5 sm:p-6">
            <span className="rv-eyebrow">Granular Breakdown</span>
            <h2 className="text-2xl font-extrabold text-[var(--ink)] mt-1 mb-4">
              Topic-Wise Accuracy
            </h2>

            {/* Mobile Card List */}
            <div className="space-y-3 sm:hidden">
              {topicStats.map((t) => (
                <div
                  key={`${t.subject}-${t.unit}-${t.topic}-m`}
                  className="p-3.5 rounded-xl bg-[var(--paper)] border-2 border-[var(--line)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[var(--ink)]">{t.topic}</div>
                      <div className="font-mono text-[11px] text-[var(--mute)]">{t.subject}</div>
                    </div>
                    <span className="font-mono text-xs font-bold text-[var(--blue)]">
                      {t.totalAttempts > 0 ? `${t.accuracy}%` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs text-[var(--mute)]">
                    <span>
                      {t.attemptedQuestions}/{t.totalQuestions} ({t.completionPercent}%) ·{' '}
                      {t.totalAttempts} att
                    </span>
                    <Link
                      to={`/practice?subject=${encodeURIComponent(t.subject)}&topic=${encodeURIComponent(t.topic)}`}
                      className="font-semibold text-[var(--blue)]"
                    >
                      Practice →
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Tablet & Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b-2 border-[var(--ink)] font-mono text-xs uppercase text-[var(--mute)]">
                    <th className="py-2.5 pr-4">Topic</th>
                    <th className="py-2.5 pr-4">Subject</th>
                    <th className="py-2.5 pr-4">Coverage</th>
                    <th className="py-2.5 pr-4">Attempts</th>
                    <th className="py-2.5 pr-4">Accuracy</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {topicStats.map((t) => (
                    <tr
                      key={`${t.subject}-${t.unit}-${t.topic}`}
                      className="border-b border-[var(--line)]"
                    >
                      <td className="py-3 pr-4 font-bold text-[var(--ink)]">{t.topic}</td>
                      <td className="py-3 pr-4 text-[var(--mute)]">{t.subject}</td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {t.attemptedQuestions}/{t.totalQuestions} ({t.completionPercent}%)
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">{t.totalAttempts}</td>
                      <td className="py-3 pr-4 font-mono text-xs font-bold">
                        {t.totalAttempts > 0 ? `${t.accuracy}%` : '—'}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/practice?subject=${encodeURIComponent(t.subject)}&topic=${encodeURIComponent(t.topic)}`}
                          className="font-mono text-xs font-semibold text-[var(--blue)] hover:underline"
                        >
                          Practice →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Mock Test History Table (Cards on Phone, Table on Tablet/Desktop) */}
          {store.mockResults.length > 0 && (
            <section className="rv-panel p-5 sm:p-6">
              <span className="rv-eyebrow">Exam History</span>
              <h2 className="text-2xl font-extrabold text-[var(--ink)] mt-1 mb-4">
                Mock Test Log
              </h2>

              <div className="space-y-3 sm:hidden">
                {store.mockResults.map((m) => (
                  <div
                    key={`${m.id}-m`}
                    className="p-3.5 rounded-xl bg-[var(--paper)] border-2 border-[var(--line)] space-y-1.5"
                  >
                    <div className="font-bold text-sm text-[var(--ink)]">{m.title}</div>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[var(--mute)]">
                      <span>
                        Score: <strong className="text-[var(--ink)]">{m.score}/{m.totalQuestions}</strong>
                      </span>
                      <span>
                        Acc: <strong className="text-[var(--blue)]">{m.accuracy}%</strong>
                      </span>
                      <span>{formatDuration(m.timeTakenSeconds)}</span>
                      <span>{new Date(m.submittedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b-2 border-[var(--ink)] font-mono text-xs uppercase text-[var(--mute)]">
                      <th className="py-2.5 pr-4">Test Title</th>
                      <th className="py-2.5 pr-4">Score</th>
                      <th className="py-2.5 pr-4">Accuracy</th>
                      <th className="py-2.5 pr-4">Time Taken</th>
                      <th className="py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {store.mockResults.map((m) => (
                      <tr key={m.id} className="border-b border-[var(--line)]">
                        <td className="py-3 pr-4 font-bold text-[var(--ink)]">{m.title}</td>
                        <td className="py-3 pr-4 font-mono text-xs">
                          {m.score}/{m.totalQuestions}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs font-bold text-[var(--blue)]">
                          {m.accuracy}%
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">
                          {formatDuration(m.timeTakenSeconds)}
                        </td>
                        <td className="py-3 font-mono text-xs text-[var(--mute)]">
                          {new Date(m.submittedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

